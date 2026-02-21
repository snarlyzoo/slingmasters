import { Service, OnStart } from "@flamework/core";
import { HttpService, MemoryStoreService, Players, TeleportService } from "@rbxts/services";
import { MATCH_CONFIG_TTL, MEMORY_STORE_MAP_NAME, PLACE_IDS } from "shared/constants";
import { BotDifficulty, MatchConfig } from "shared/types";

const TEST_MODE = "bot" as "bot" | "two-player";
const TEST_BOT_DIFFICULTY = BotDifficulty.Medium;

@Service()
class LobbyService implements OnStart {
	async onStart() {
		if (TEST_MODE === "two-player") {
			const [player1, player2] = await this.waitForPlayers(2);
			this.startMatch(player1, player2);
		} else if (TEST_MODE === "bot") {
			const [player] = await this.waitForPlayers(1);
			this.startMatch(player, undefined, TEST_BOT_DIFFICULTY);
		}
	}

	private async startMatch(player1: Player, player2?: Player, botDifficulty = BotDifficulty.Medium) {
		const matchId = HttpService.GenerateGUID(false);
		const matchConfig: MatchConfig = {
			matchId,
			player1UserId: player1.UserId,
			player2Config: player2
				? { type: "human", userId: player2.UserId }
				: { type: "bot", difficulty: botDifficulty },
		};

		try {
			this.storeMatchConfig(matchConfig);
			this.teleportToMatch(matchId, player1, player2);
		} catch (err) {
			warn(`Failed to start match: ${err}`);
		}
	}

	private storeMatchConfig(matchConfig: MatchConfig) {
		const hashMap = MemoryStoreService.GetHashMap(MEMORY_STORE_MAP_NAME);
		const [ok, err] = pcall(() => hashMap.SetAsync(matchConfig.matchId, matchConfig, MATCH_CONFIG_TTL));
		if (!ok) throw err;
	}

	private teleportToMatch(matchId: string, player1: Player, player2?: Player) {
		const players = [player1];
		if (player2) players.push(player2);

		const teleportOptions = new Instance("TeleportOptions");
		teleportOptions.ShouldReserveServer = true;
		teleportOptions.SetTeleportData({ matchId });

		const [ok, err] = pcall(() => TeleportService.TeleportAsync(PLACE_IDS.Match, players, teleportOptions));
		if (!ok) throw err;
	}

	private waitForPlayers(count: number): Promise<Player[]> {
		return new Promise((resolve) => {
			const check = () => {
				const players = Players.GetPlayers();
				if (players.size() >= count) {
					connection.Disconnect();
					const result: Player[] = [];
					for (let i = 0; i < count; i++) result.push(players[i]);
					resolve(result);
				}
			};
			check();
			const connection = Players.PlayerAdded.Connect(check);
		});
	}
}

export default LobbyService;
