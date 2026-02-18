import { Components } from "@flamework/components";
import { Service, OnStart } from "@flamework/core";
import MatchPlayerComponent from "server/components/MatchPlayerComponent";
import { MATCH_COUNTDOWN_DURATION, PLAYER_TURN_DURATION } from "server/constants";
import { Events } from "server/network";
import { MatchState } from "shared/types";
import PlayerService from "./PlayerService";

@Service()
class MatchService implements OnStart {
	constructor(private readonly components: Components, private readonly playerService: PlayerService) {}

	private state = MatchState.WaitingForPlayers;

	private matchPlayer1!: MatchPlayerComponent;
	private matchPlayer2!: MatchPlayerComponent;
	private activePlayerIndex = 0;

	async onStart() {
		try {
			await this.waitForPlayers();
			await this.runCountdown();
			await this.runMatch();
		} catch (err) {
			warn(`Match failed: ${err}`);

			// TODO: Handle match failure (e.g., not enough players joined in time)
		}
	}

	private async waitForPlayers() {
		this.state = MatchState.WaitingForPlayers;

		print("Waiting for players to join...");

		const [player1, player2] = await this.playerService.waitForPlayers();
		this.matchPlayer1 = this.components.addComponent<MatchPlayerComponent>(player1);
		this.matchPlayer2 = this.components.addComponent<MatchPlayerComponent>(player2);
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

		print(`Players ${player1.Name} and ${player2.Name} have joined the match!`);
	}

	private async runCountdown() {
		this.state = MatchState.Countdown;
		Events.MatchStarted.broadcast(this.matchPlayer1.instance, this.matchPlayer2.instance, MATCH_COUNTDOWN_DURATION);

		for (let i = MATCH_COUNTDOWN_DURATION; i > 0; i--) {
			print(`Match starting in ${i}...`);
			await Promise.delay(1);
		}
	}

	private async runMatch() {
		this.state = MatchState.InProgress;

		print("Match started!");

		while (this.state === MatchState.InProgress) {
			await this.runTurn();
			this.activePlayerIndex = 1 - this.activePlayerIndex;
		}
	}

	private async runTurn() {
		const matchPlayer = this.activePlayerIndex === 0 ? this.matchPlayer1 : this.matchPlayer2;
		Events.TurnStarted.broadcast(matchPlayer.instance, PLAYER_TURN_DURATION);

		print(`It's ${matchPlayer.instance.Name}'s turn!`);

		try {
			const { angle, power } = await matchPlayer.waitForFire(PLAYER_TURN_DURATION);
			print(`${matchPlayer.instance.Name} fired with angle ${angle} and power ${power}`);
		} catch (err) {
			warn(`Turn failed for ${matchPlayer.instance.Name}: ${err}`);
		}
	}

	private onPlayerDisconnected(player: Player) {}
}

export default MatchService;
