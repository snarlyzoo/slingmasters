import { Controller, OnStart } from "@flamework/core";
import { RunService, TeleportService } from "@rbxts/services";
import { matchPlayersAtom, matchStateTypeAtom } from "match/client/atoms";
import { Events } from "match/client/network";
import { MatchBotInstance, MatchStateType } from "match/shared/types";

@Controller()
class MatchController implements OnStart {
	onStart() {
		try {
			this.reportMatchId();
		} catch (err) {
			warn(`Failed to report match ID: ${err}`);
		}

		Events.MatchStarted.connect((player1, player2) => this.onMatchStarted(player1, player2));
		Events.TurnStarted.connect((player) => this.onTurnStarted(player));
	}

	private reportMatchId() {
		const raw = TeleportService.GetLocalPlayerTeleportData() as { matchId: string } | undefined;
		if (raw?.matchId !== undefined) {
			Events.ReportMatchId(raw.matchId);
		} else if (RunService.IsStudio()) {
			print("Running in Studio, using mock match ID");
			Events.ReportMatchId("123456789");
		} else {
			throw "No matchId found in teleport data";
		}
	}

	private onMatchStarted(player1: Player, player2: Player | MatchBotInstance) {
		matchPlayersAtom({ player1, player2 });
		matchStateTypeAtom(MatchStateType.Countdown);
	}

	private onTurnStarted(player: Player | MatchBotInstance) {
		const matchStateType = matchStateTypeAtom();
		if (matchStateType === MatchStateType.Countdown) {
			matchStateTypeAtom(MatchStateType.InProgress);
		} else if (matchStateType !== MatchStateType.InProgress) {
			throw "Match is not in a valid state for a turn to start";
		}

		const matchPlayers = matchPlayersAtom();
		if (!matchPlayers) throw "Match players not found";

		const { player1, player2 } = matchPlayers;
	}
}

export default MatchController;
