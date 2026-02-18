import React, { useEffect, useState } from "@rbxts/react";
import { Events } from "client/network";
import { LoadingScreen, MatchStartScreen } from "./screens";
import { MatchStartData } from "shared/types";

enum ScreenType {
	Loading,
	MatchStart,
}

const App = (): React.Element => {
	const [screen, setScreen] = useState(ScreenType.Loading);
	const [matchStartData, setMatchStartData] = useState<MatchStartData | undefined>(undefined);

	useEffect(() => {
		const connections = [
			Events.MatchStarted.connect((player1, player2, countdown) => {
				setMatchStartData({ player1, player2, countdown });
				setScreen(ScreenType.MatchStart);
			}),
		];
		return () => connections.forEach((connection) => connection.Disconnect());
	}, []);

	return (
		<>
			{screen === ScreenType.Loading && <LoadingScreen />}
			{screen === ScreenType.MatchStart && matchStartData && <MatchStartScreen {...matchStartData} />}
		</>
	);
};

export default App;
