import { Networking } from "@flamework/networking";
import { MatchBotInstance } from "./types";

interface ClientToServerEvents {
	ReportMatchId: (matchId: string) => void;

	RequestShot: (angle: number, power: number) => void;
}

interface ServerToClientEvents {
	MatchStarted: (player1: Player, player2: Player | MatchBotInstance) => void;
	TurnStarted: (player: Player | MatchBotInstance, duration: number) => void;

	ProjectileFired: (
		player: Player | MatchBotInstance,
		projectileId: string,
		origin: Vector3,
		forward: Vector3,
		angle: number,
		power: number,
		timestamp: number,
	) => void;
	ProjectileLanded: (projectileId: string, hitPlayer: Player | MatchBotInstance | undefined) => void;
}

interface ClientToServerFunctions {}

interface ServerToClientFunctions {}

export const GlobalEvents = Networking.createEvent<ClientToServerEvents, ServerToClientEvents>();
export const GlobalFunctions = Networking.createFunction<ClientToServerFunctions, ServerToClientFunctions>();
