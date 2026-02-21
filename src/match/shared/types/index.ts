export enum MatchStateType {
	WaitingForPlayers,
	Countdown,
	InProgress,
}

export type MatchBotInstance = {
	Name: string;
	readonly UserId: number;
	TeamColor: BrickColor;
	Character: Model | undefined;
};
