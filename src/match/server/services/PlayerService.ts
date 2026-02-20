import { Service, OnStart } from "@flamework/core";
import { Players } from "@rbxts/services";
import Signal from "@rbxts/signal";
import { PLAYER_JOIN_TIMEOUT, TEAM_ONE_COLOR, TEAM_TWO_COLOR } from "match/server/constants";

@Service()
class PlayerService implements OnStart {
	readonly PlayerConnected = new Signal<(player: Player) => void>();
	readonly PlayerDisconnected = new Signal<(player: Player) => void>();

	private player1: Player | undefined;
	private player2: Player | undefined;

	private spectators = new Set<Player>();

	onStart() {
		for (const player of Players.GetPlayers()) this.onPlayerAdded(player);
		Players.PlayerAdded.Connect((player) => this.onPlayerAdded(player));
		Players.PlayerRemoving.Connect((player) => this.onPlayerRemoving(player));
	}

	waitForPlayers(timeout = PLAYER_JOIN_TIMEOUT): Promise<[Player, Player]> {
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

	private onPlayerAdded(player: Player) {
		if (!this.player1) {
			this.player1 = player;
			player.TeamColor = TEAM_ONE_COLOR;
			this.PlayerConnected.Fire(player);
		} else if (!this.player2) {
			this.player2 = player;
			player.TeamColor = TEAM_TWO_COLOR;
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
