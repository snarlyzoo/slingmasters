import { Components } from "@flamework/components";
import { Service, OnStart } from "@flamework/core";
import { Workspace } from "@rbxts/services";
import MatchBot from "match/server/classes/MatchBot";
import MatchPlayerComponent from "match/server/components/MatchPlayerComponent";
import {
	MATCH_COUNTDOWN_DURATION,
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
			this.matchPlayer2 = new MatchBot(this.matchConfig.player2Config.difficulty, TEAM_TWO_COLOR);
		} else {
			const [player1, player2] = await this.playerService.waitForTwoPlayers();
			this.matchPlayer1 = this.components.addComponent<MatchPlayerComponent>(player1);
			this.matchPlayer2 = this.components.addComponent<MatchPlayerComponent>(player2);
			this.matchPlayer2.instance.TeamColor = TEAM_TWO_COLOR;
		}
		this.matchPlayer1.instance.TeamColor = TEAM_ONE_COLOR;

		this.activePlayerIndex = math.random(0, 1);

		this.playerService.PlayerDisconnected.Connect((player) => this.onPlayerDisconnected(player));

		this.matchPlayer1.forward = new Vector3(-1, 0, 0);
		this.matchPlayer2.forward = new Vector3(1, 0, 0);
		await Promise.all([this.matchPlayer1.loadCharacterAsync(), this.matchPlayer2.loadCharacterAsync()]);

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
			if (!character) throw "Character not found";

			const origin = character.GetPivot().Position;
			const forward = activePlayer.forward;

			const { angle, power } = await activePlayer.waitForShot(PLAYER_TURN_DURATION);

			const raycastParams = new RaycastParams();
			raycastParams.FilterDescendantsInstances = [character];
			raycastParams.FilterType = Enum.RaycastFilterType.Exclude;

			const { id: projectileId, promise: projectilePromise } = this.projectileService.simulateProjectile(
				origin,
				forward,
				angle,
				power,
				raycastParams,
			);

			Events.ProjectileFired.broadcast(
				activePlayer.instance,
				projectileId,
				origin,
				forward,
				angle,
				power,
				Workspace.GetServerTimeNow(),
			);

			const raycastResult = await projectilePromise;

			let hitPlayer: Player | MatchBotInstance | undefined;
			if (raycastResult) {
				const hitCharacter = raycastResult.Instance.Parent;
				const humanoid = hitCharacter?.FindFirstChildOfClass("Humanoid");
				if (hitCharacter && humanoid) {
					if (hitCharacter !== otherPlayer.instance.Character) throw "Player hit an invalid humanoid";

					const damage = 25; // TODO: Calculate damage based on angle/power/etc.
					humanoid.TakeDamage(damage);
					print(`${activePlayer.instance.Name} hit ${otherPlayer.instance.Name} for ${damage} damage!`);

					hitPlayer = otherPlayer.instance;
				}
			}
			Events.ProjectileLanded.broadcast(projectileId, hitPlayer);

			await Promise.delay(PLAYER_POST_TURN_DELAY);
		} catch (err) {
			warn(`Turn failed for ${activePlayer.instance.Name}: ${err}`);
		}
	}

	private onPlayerDisconnected(player: Player) {}
}

export default MatchService;
