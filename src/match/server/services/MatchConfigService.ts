import { Service, OnStart } from "@flamework/core";
import { MemoryStoreService, RunService } from "@rbxts/services";
import { MATCH_CONFIG_FETCH_RETRY_DELAY, MATCH_CONFIG_MAX_FETCH_ATTEMPTS } from "match/server/constants";
import { Events } from "match/server/network";
import { MEMORY_STORE_MAP_NAME } from "shared/constants";
import { MatchConfig } from "shared/types";

@Service()
class MatchConfigService implements OnStart {
	constructor() {
		this.matchConfigPromise = new Promise((resolve, reject) => {
			this.resolveMatchConfig = resolve;
			this.rejectMatchConfig = reject;
		});
	}

	private matchConfig: MatchConfig | undefined;
	private matchConfigPromise: Promise<MatchConfig>;
	private resolveMatchConfig!: (config: MatchConfig) => void;
	private rejectMatchConfig!: (reason: string) => void;

	private hasFetchStarted = false;

	onStart() {
		Events.ReportMatchId.connect((_, matchId) => this.onReportMatchId(matchId));
	}

	waitForMatchConfig(): Promise<MatchConfig> {
		return this.matchConfigPromise;
	}

	getMatchConfig(): MatchConfig | undefined {
		return this.matchConfig;
	}

	private async fetchMatchConfig(matchId: string) {
		if (RunService.IsStudio()) {
			print("Running in Studio, using mock match config");
			const mockConfig: MatchConfig = {
				matchId,
				player1UserId: 107484074,
				player2Config: { type: "bot", difficulty: 0 },
			};
			this.matchConfig = mockConfig;
			this.resolveMatchConfig(mockConfig);
			return;
		}

		const hashMap = MemoryStoreService.GetHashMap(MEMORY_STORE_MAP_NAME);
		for (let i = 0; i < MATCH_CONFIG_MAX_FETCH_ATTEMPTS; i++) {
			if (i > 0) await Promise.delay(MATCH_CONFIG_FETCH_RETRY_DELAY);
			const [ok, result] = pcall(() => hashMap.GetAsync(matchId));
			if (ok && result) {
				this.matchConfig = result as MatchConfig;
				this.resolveMatchConfig(this.matchConfig);
				print(`Successfully fetched match config: ${result}`);
				return;
			}
		}
		this.rejectMatchConfig(
			`Failed to fetch match config for matchId ${matchId} after ${MATCH_CONFIG_MAX_FETCH_ATTEMPTS} attempts`,
		);
	}

	private onReportMatchId(matchId: string) {
		if (this.hasFetchStarted) return;
		this.hasFetchStarted = true;
		this.fetchMatchConfig(matchId);
	}
}

export default MatchConfigService;
