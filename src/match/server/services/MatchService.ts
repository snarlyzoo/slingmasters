import { Components } from "@flamework/components";
import { Service, OnStart } from "@flamework/core";
import MatchBot from "match/server/classes/MatchBot";
import MatchPlayerComponent from "match/server/components/MatchPlayerComponent";
import { MATCH_COUNTDOWN_DURATION, PLAYER_TURN_DURATION, TEAM_ONE_COLOR, TEAM_TWO_COLOR } from "match/server/constants";
import { Events } from "match/server/network";
import { IMatchPlayer } from "match/server/types";
import { MatchStateType } from "match/shared/types";
import { MatchConfig } from "shared/types";
import MatchConfigService from "./MatchConfigService";
import PlayerService from "./PlayerService";

@Service()
class MatchService implements OnStart {
	constructor(
		private readonly components: Components,
		private readonly matchConfigService: MatchConfigService,
		private readonly playerService: PlayerService,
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

		await Promise.all([
			this.matchPlayer1
				.loadCharacterAsync()
				.andThen((character) =>
					character.PivotTo(CFrame.lookAlong(character.GetPivot().Position, new Vector3(-1, 0, 0))),
				),
			this.matchPlayer2
				.loadCharacterAsync()
				.andThen((character) =>
					character.PivotTo(CFrame.lookAlong(character.GetPivot().Position, new Vector3(1, 0, 0))),
				),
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

		print("Match started!");

		while (this.state === MatchStateType.InProgress) {
			await this.runTurn();
			this.activePlayerIndex = 1 - this.activePlayerIndex;
		}
	}

	private async runTurn() {
		const matchPlayer = this.activePlayerIndex === 0 ? this.matchPlayer1 : this.matchPlayer2;
		Events.TurnStarted.broadcast(matchPlayer.instance, PLAYER_TURN_DURATION);

		print(`It's ${matchPlayer.instance.Name}'s turn!`);

		try {
			const { angle, power } = await matchPlayer.waitForShot(PLAYER_TURN_DURATION);
			print(`${matchPlayer.instance.Name} shot with angle ${math.deg(angle)} and power ${power * 100}%`);
		} catch (err) {
			warn(`Turn failed for ${matchPlayer.instance.Name}: ${err}`);
		}
	}

	private onPlayerDisconnected(player: Player) {}
}

export default MatchService;
