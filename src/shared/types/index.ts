export enum BotDifficulty {
	Easy,
	Medium,
	Hard,
}

export interface MatchConfig {
	matchId: string;
	player1UserId: number;
	player2Config: { type: "human"; userId: number } | { type: "bot"; difficulty: BotDifficulty };
}
