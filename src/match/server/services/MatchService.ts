import { Components } from "@flamework/components";
import { Service, OnStart } from "@flamework/core";
import { Workspace } from "@rbxts/services";
import MatchBot from "match/server/classes/MatchBot";
import MatchPlayerComponent from "match/server/components/MatchPlayerComponent";
import {
	MATCH_COUNTDOWN_DURATION,
	MAX_ANGLE_ERROR,
	MAX_ORIGIN_ERROR,
	PING_ERROR_TOLERANCE,
	PLAYER_POST_TURN_DELAY,
	PLAYER_TURN_DURATION,
	TEAM_ONE_COLOR,
	TEAM_TWO_COLOR,
} from "match/server/constants";
import { Events } from "match/server/network";
import { IMatchPlayer } from "match/server/types";
import { MatchBotInstance, MatchStateType } from "match/shared/types";
import { MatchConfig } from "shared/types";
import MatchConfigService from "./MatchConfigService";
import PlayerService from "./PlayerService";
import ProjectileService from "./ProjectileService";
import { ServerSender } from "@flamework/networking/out/events/types";
import { calculatePosition } from "match/shared/utils";

@Service()
class MatchService implements OnStart {
	constructor(
		private readonly components: Components,
		private readonly matchConfigService: MatchConfigService,
		private readonly playerService: PlayerService,
		private readonly projectileService: ProjectileService,
	) {}

	private state = MatchStateType.WaitingForPlayers;

	private matchConfig!: MatchConfig;

	private matchPlayer1!: MatchPlayerComponent;
	private matchPlayer2!: IMatchPlayer;

	private activePlayerIndex = 0;

	async onStart() {
		try {
			this.matchConfig = await this.matchConfigService.waitForMatchConfig();

			await this.waitForPlayers();
			await this.runCountdown();
			await this.runMatch();
		} catch (err) {
			warn(`Match failed: ${err}`);

			// TODO: Handle match failure (e.g., not enough players joined in time)
		}
	}

	private async waitForPlayers() {
		this.state = MatchStateType.WaitingForPlayers;

		print("Waiting for players to join...");

		if (this.matchConfig.player2Config.type === "bot") {
			this.matchPlayer1 = this.components.addComponent<MatchPlayerComponent>(
				await this.playerService.waitForPlayer(),
			);
			this.matchPlayer2 = new MatchBot(
				this.components,
				this.matchConfig.player2Config.difficulty,
				TEAM_TWO_COLOR,
			);
		} else {
			const [player1, player2] = await this.playerService.waitForTwoPlayers();
			this.matchPlayer1 = this.components.addComponent<MatchPlayerComponent>(player1);
			this.matchPlayer2 = this.components.addComponent<MatchPlayerComponent>(player2);
			this.matchPlayer2.instance.TeamColor = TEAM_TWO_COLOR;
		}
		this.matchPlayer1.instance.TeamColor = TEAM_ONE_COLOR;

		this.playerService.PlayerDisconnected.Connect((player) => this.onPlayerDisconnected(player));

		this.matchPlayer1.forward = new Vector3(-1, 0, 0);
		this.matchPlayer2.forward = new Vector3(1, 0, 0);

		await Promise.all([
			this.matchPlayer1.loadCharacterAsync().catch((reason) => {
				throw `Failed to load character for ${this.matchPlayer1.instance.Name}: ${reason}`;
			}),
			this.matchPlayer2.loadCharacterAsync().catch((reason) => {
				throw `Failed to load character for ${this.matchPlayer2.instance.Name}: ${reason}`;
			}),
		]);

		print("Both players have joined!");
	}

	private async runCountdown() {
		this.state = MatchStateType.Countdown;
		Events.MatchStarted.broadcast(this.matchPlayer1.instance, this.matchPlayer2.instance);

		for (let i = MATCH_COUNTDOWN_DURATION; i > 0; i--) {
			print(`Match starting in ${i}...`);
			await Promise.delay(1);
		}
	}

	private async runMatch() {
		this.state = MatchStateType.InProgress;

		this.activePlayerIndex = math.random(0, 1);

		print("Match started!");

		while (this.state === MatchStateType.InProgress) {
			await this.runTurn();
			this.activePlayerIndex = 1 - this.activePlayerIndex;
		}
	}

	private async runTurn() {
		const [activePlayer, otherPlayer] =
			this.activePlayerIndex === 0
				? [this.matchPlayer1, this.matchPlayer2]
				: [this.matchPlayer2, this.matchPlayer1];
		Events.TurnStarted.broadcast(activePlayer.instance, PLAYER_TURN_DURATION);

		print(`It's ${activePlayer.instance.Name}'s turn!`);

		try {
			const character = activePlayer.instance.Character;
			assert(character, "Character not found");

			const otherCharacter = otherPlayer.instance.Character;
			assert(otherCharacter, "Other character not found");

			const weapon = activePlayer.getWeapon();

			const { id, projectileRecord } = await activePlayer.waitForProjectileFire(PLAYER_TURN_DURATION);

			this.broadcastExceptMatchPlayer(
				Events.ProjectileFired,
				activePlayer.instance,
				activePlayer.instance,
				weapon.instance,
				id,
				projectileRecord.origin,
				projectileRecord.forward,
				projectileRecord.angle,
				projectileRecord.power,
			);

			const { hit, damage } = await activePlayer.waitForProjectileHitRegistration(
				id,
				projectileRecord,
				otherCharacter,
			);

			if (hit) {
				const humanoid = otherCharacter.FindFirstChildOfClass("Humanoid");
				assert(humanoid, `Humanoid not found on ${otherCharacter.Name}`);

				humanoid.TakeDamage(damage);

				print(`${activePlayer.instance.Name} hit ${otherPlayer.instance.Name} for ${damage} damage!`);
			}

			/**
			if (hitPosition && hitInstance) {
				const hitCharacter = hitInstance.Parent;
				const humanoid = hitCharacter?.FindFirstChildOfClass("Humanoid");
				if (hitCharacter && humanoid && hitCharacter === otherPlayer.instance.Character) {
					if (typeIs(activePlayer.instance, "Instance")) {
						const serverHitTimestamp = Workspace.GetServerTimeNow();
						if (
							hitTimestamp > serverHitTimestamp ||
							serverHitTimestamp - hitTimestamp >
								activePlayer.instance.GetNetworkPing() + PING_ERROR_TOLERANCE
						)
							throw "Projectile hit timestamp is too far from server time";

						const position = projectileRecord.origin;
						const speed = projectileRecord.power * weapon.attributes.ProjectileSpeed;
						const velocity = projectileRecord.forward
							.mul(math.cos(projectileRecord.angle) * speed)
							.add(Vector3.yAxis.mul(math.sin(projectileRecord.angle) * speed));
						const acceleration = weapon.attributes.ProjectileAcceleration;
						const t = hitTimestamp - firedTimestamp;
						const serverHitPosition = calculatePosition(position, velocity, acceleration, t);
						if (hitPosition.sub(serverHitPosition).Magnitude > MAX_ORIGIN_ERROR)
							throw "Projectile hit position is too far from calculated position";
					}

					const damage = 25; // TODO: Calculate damage based on angle/power/etc.
					humanoid.TakeDamage(damage);

					print(`${activePlayer.instance.Name} hit ${otherPlayer.instance.Name} for ${damage} damage!`);
				}
			}
			*/

			this.broadcastExceptMatchPlayer(Events.ProjectileHit, activePlayer.instance, id);

			await Promise.delay(PLAYER_POST_TURN_DELAY);
		} catch (err) {
			warn(`Turn failed for ${activePlayer.instance.Name}: ${err}`);
		}
	}

	private broadcastExceptMatchPlayer<T extends unknown[]>(
		event: ServerSender<T>,
		matchPlayer: Player | MatchBotInstance,
		...args: T
	) {
		if (typeIs(matchPlayer, "Instance")) {
			event.except(matchPlayer, ...args);
		} else {
			event.broadcast(...args);
		}
	}

	private onPlayerDisconnected(player: Player) {}
}

export default MatchService;
