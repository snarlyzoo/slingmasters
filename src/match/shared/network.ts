import { Networking } from "@flamework/networking";
import { MatchBotInstance } from "./types";

interface ClientToServerEvents {
	ReportMatchId: (matchId: string) => void;

	RequestShot: (angle: number, power: number) => void;
}

interface ServerToClientEvents {
	MatchStarted: (player1: Player, player2: Player | MatchBotInstance) => void;
	TurnStarted: (player: Player | MatchBotInstance, duration: number) => void;
}

interface ClientToServerFunctions {}

interface ServerToClientFunctions {}

export const GlobalEvents = Networking.createEvent<ClientToServerEvents, ServerToClientEvents>();
export const GlobalFunctions = Networking.createFunction<ClientToServerFunctions, ServerToClientFunctions>();
