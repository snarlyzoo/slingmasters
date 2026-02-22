import React, { useMemo } from "@rbxts/react";
import { useAtom } from "@rbxts/react-charm";
import { Players } from "@rbxts/services";
import { matchPlayersAtom, matchStateTypeAtom } from "match/client/atoms";
import { MatchStateType } from "match/shared/types";
import { GameScreen, LoadingScreen, MatchIntroScreen } from "./screens";

const App = (): React.Element => {
	const matchStateType = useAtom(matchStateTypeAtom);
	const matchPlayers = useAtom(matchPlayersAtom);

	const [leftPlayer, rightPlayer] = useMemo(() => {
		if (!matchPlayers) return [undefined, undefined];
		const { player1, player2 } = matchPlayers;
		return player2 === Players.LocalPlayer ? [player2 as Player, player1] : [player1, player2];
	}, [matchPlayers]);

	if (!leftPlayer || !rightPlayer) return <LoadingScreen />;

	switch (matchStateType) {
		case MatchStateType.Countdown:
			return <MatchIntroScreen leftPlayer={leftPlayer} rightPlayer={rightPlayer} />;
		case MatchStateType.InProgress:
			return <GameScreen leftPlayer={leftPlayer} rightPlayer={rightPlayer} />;
		default:
			return <LoadingScreen />;
	}
};

export default App;
