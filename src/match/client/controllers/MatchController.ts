import { Controller, OnStart } from "@flamework/core";
import { matchPlayersAtom, matchStateTypeAtom } from "match/client/atoms";
import { Events } from "match/client/network";
import { MatchStateType } from "match/shared/types";

@Controller()
class MatchController implements OnStart {
	onStart() {
		Events.MatchStarted.connect((player1, player2) => this.onMatchStarted(player1, player2));
		Events.TurnStarted.connect((player) => this.onTurnStarted(player));
	}

	private onMatchStarted(player1: Player, player2: Player) {
		matchPlayersAtom({ player1, player2 });
		matchStateTypeAtom(MatchStateType.Countdown);
	}

	private onTurnStarted(player: Player) {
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
