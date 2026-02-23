import { MatchBotInstance } from "match/shared/types";

export interface IMatchPlayer {
	readonly instance: Player | MatchBotInstance;
	loadCharacterAsync(): Promise<Model>;
	waitForShot(timeout: number): Promise<{ angle: number; power: number }>;
}
