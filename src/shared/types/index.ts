export enum MatchState {
	WaitingForPlayers,
	Countdown,
	InProgress,
}

export type MatchData = {
	player1: [Player, number];
	player2: [Player, number];
};
