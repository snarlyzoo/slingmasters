import { Networking } from "@flamework/networking";
import { MatchData } from "./types";

interface ClientToServerEvents {
	RequestFire: (angle: number, power: number) => void;
}

interface ServerToClientEvents {
	MatchStarted: (matchData: MatchData, countdown: number) => void;
}

interface ClientToServerFunctions {}

interface ServerToClientFunctions {}

export const GlobalEvents = Networking.createEvent<ClientToServerEvents, ServerToClientEvents>();
export const GlobalFunctions = Networking.createFunction<ClientToServerFunctions, ServerToClientFunctions>();
