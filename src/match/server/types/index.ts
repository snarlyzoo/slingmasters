import { MatchBotInstance } from "match/shared/types";

export interface IMatchPlayer {
	readonly instance: Player | MatchBotInstance;
	forward: Vector3;
	loadCharacterAsync(): Promise<Model>;
	waitForShot(timeout: number): Promise<{ angle: number; power: number }>;
}
