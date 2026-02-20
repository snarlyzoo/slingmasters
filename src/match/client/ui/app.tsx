import React from "@rbxts/react";
import { useAtom } from "@rbxts/react-charm";
import { matchPlayersAtom, matchStateTypeAtom } from "match/client/atoms";
import { MatchStateType } from "match/shared/types";
import { LoadingScreen, MatchStartScreen } from "./screens";

const App = (): React.Element => {
	const matchStateType = useAtom(matchStateTypeAtom);
	const matchPlayers = useAtom(matchPlayersAtom);

	switch (matchStateType) {
		case MatchStateType.WaitingForPlayers:
			return <LoadingScreen />;
		case MatchStateType.Countdown:
			if (!matchPlayers) throw "Match players not found";
			return <MatchStartScreen player1={matchPlayers.player1} player2={matchPlayers.player2} />;
		case MatchStateType.InProgress:
			return <></>; // TODO: Game screen
	}
};

export default App;
