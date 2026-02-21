import { Service, OnStart } from "@flamework/core";
import { Players } from "@rbxts/services";
import Signal from "@rbxts/signal";
import { PLAYER_JOIN_TIMEOUT } from "match/server/constants";
import { MatchConfig } from "shared/types";
import MatchConfigService from "./MatchConfigService";

@Service()
class PlayerService implements OnStart {
	readonly PlayerConnected = new Signal<(player: Player) => void>();
	readonly PlayerDisconnected = new Signal<(player: Player) => void>();

	constructor(private readonly matchConfigService: MatchConfigService) {}

	private player1: Player | undefined;
	private player2: Player | undefined;

	private spectators = new Set<Player>();

	onStart() {
		const pendingPlayers = new Set(Players.GetPlayers());
		this.matchConfigService.waitForMatchConfig().andThen((config) => {
			for (const player of pendingPlayers) this.assignPlayer(player, config);
		});

		Players.PlayerAdded.Connect((player) => {
			const matchConfig = this.matchConfigService.getMatchConfig();
			if (matchConfig) {
				this.assignPlayer(player, matchConfig);
			} else {
				pendingPlayers.add(player);
			}
		});
		Players.PlayerRemoving.Connect((player) => {
			pendingPlayers.delete(player);
			this.onPlayerRemoving(player);
		});
	}

	waitForPlayer(timeout = PLAYER_JOIN_TIMEOUT): Promise<Player> {
		return new Promise((resolve, reject) => {
			if (this.player1) {
				resolve(this.player1);
			} else {
				const connection = this.PlayerConnected.Connect((player) => {
					if (this.player1) {
						task.cancel(timer);
						connection.Disconnect();
						resolve(this.player1);
					}
				});
				const timer = task.delay(timeout, () => {
					connection.Disconnect();
					reject("Timed out waiting for player to join");
				});
			}
		});
	}

	waitForTwoPlayers(timeout = PLAYER_JOIN_TIMEOUT): Promise<[Player, Player]> {
		return new Promise((resolve, reject) => {
			if (this.player1 && this.player2) {
				resolve([this.player1, this.player2]);
			} else {
				const connection = this.PlayerConnected.Connect(() => {
					if (this.player1 && this.player2) {
						task.cancel(timer);
						connection.Disconnect();
						resolve([this.player1, this.player2]);
					}
				});
				const timer = task.delay(timeout, () => {
					connection.Disconnect();
					reject("Timed out waiting for players to join");
				});
			}
		});
	}

	private assignPlayer(player: Player, config: MatchConfig) {
		if (!this.player1 && player.UserId === config.player1UserId) {
			this.player1 = player;
			this.PlayerConnected.Fire(player);
		} else if (
			!this.player2 &&
			config.player2Config.type === "human" &&
			player.UserId === config.player2Config.userId
		) {
			this.player2 = player;
			this.PlayerConnected.Fire(player);
		} else {
			this.spectators.add(player);
		}
	}

	private onPlayerRemoving(player: Player) {
		if (player === this.player1) {
			this.player1 = undefined;
			this.PlayerDisconnected.Fire(player);
		} else if (player === this.player2) {
			this.player2 = undefined;
			this.PlayerDisconnected.Fire(player);
		} else {
			this.spectators.delete(player);
		}
	}
}

export default PlayerService;
