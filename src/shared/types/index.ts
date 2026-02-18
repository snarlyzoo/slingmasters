export enum MatchState {
	WaitingForPlayers,
	Countdown,
	InProgress,
}

export interface MatchStartData {
	player1: Player;
	player2: Player;
	countdown: number;
}
