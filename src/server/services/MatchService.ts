import { Service, OnStart } from "@flamework/core";
import { HUMANOID_MAX_HEALTH, MATCH_COUNTDOWN_DURATION } from "server/constants";
import { Events } from "server/network";
import { MatchData, MatchState } from "shared/types";
import PlayerService from "./PlayerService";

@Service()
class MatchService implements OnStart {
	constructor(private readonly playerService: PlayerService) {}

	private state = MatchState.WaitingForPlayers;

	private matchData: MatchData | undefined;
	private activePlayerIndex = 0;

	async onStart() {
		try {
			await this.waitForPlayers();
			await this.runCountdown();
		} catch (err) {
			warn(`Match failed: ${err}`);

			// TODO: Handle match failure (e.g., not enough players joined in time)
		}
	}

	private async waitForPlayers() {
		this.state = MatchState.WaitingForPlayers;

		print("Waiting for players to join...");

		const [player1, player2] = await this.playerService.waitForPlayers();
		this.matchData = {
			player1: [player1, HUMANOID_MAX_HEALTH],
			player2: [player2, HUMANOID_MAX_HEALTH],
		};
		this.activePlayerIndex = math.random(0, 1);

		this.playerService.PlayerDisconnected.Connect((player) => this.onPlayerDisconnected(player));
		Events.RequestFire.connect((player, angle, power) => this.onRequestFire(player, angle, power));

		player1.LoadCharacterAsync();
		player2.LoadCharacterAsync();

		print(`Players joined: ${player1.Name} and ${player2.Name}`);
	}

	private async runCountdown() {
		this.state = MatchState.Countdown;
		Events.MatchStarted.broadcast(this.getMatchData(), MATCH_COUNTDOWN_DURATION);

		await new Promise<void>((resolve) => {
			for (let i = MATCH_COUNTDOWN_DURATION; i > 0; i--) {
				print(`Match starting in ${i}...`);
				task.wait(1);
			}
			resolve();
		});
	}

	private onRequestFire(player: Player, angle: number, power: number) {}

	private onPlayerDisconnected(player: Player) {}

	private getMatchData() {
		assert(this.matchData, "Match data not found");
		return this.matchData;
	}
}

export default MatchService;
