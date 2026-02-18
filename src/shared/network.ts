import { Networking } from "@flamework/networking";

interface ClientToServerEvents {
	RequestFire: (angle: number, power: number) => void;
}

interface ServerToClientEvents {
	MatchStarted: (player1: Player, player2: Player, countdown: number) => void;
	TurnStarted: (player: Player, duration: number) => void;
}

interface ClientToServerFunctions {}

interface ServerToClientFunctions {}

export const GlobalEvents = Networking.createEvent<ClientToServerEvents, ServerToClientEvents>();
export const GlobalFunctions = Networking.createFunction<ClientToServerFunctions, ServerToClientFunctions>();
