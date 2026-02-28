import { Networking } from "@flamework/networking";
import { MatchBotInstance } from "./types";

interface ClientToServerEvents {
	ReportMatchId: (matchId: string) => void;

	RegisterProjectileHit: (
		projectileId: string,
		hitPosition: Vector3,
		hitInstance: Instance,
		timestamp: number,
	) => void;
}

interface ServerToClientEvents {
	MatchStarted: (player1: Player, player2: Player | MatchBotInstance) => void;
	TurnStarted: (player: Player | MatchBotInstance, duration: number) => void;

	ProjectileFired: (
		player: Player | MatchBotInstance,
		weaponInstance: Tool,
		projectileId: string,
		origin: Vector3,
		forward: Vector3,
		angle: number,
		power: number,
	) => void;
	ProjectileHit: (projectileId: string) => void;
}

interface ClientToServerFunctions {
	FireProjectile: (
		origin: Vector3,
		forward: Vector3,
		angle: number,
		power: number,
		timestamp: number,
	) => string | undefined;
}

interface ServerToClientFunctions {}

export const GlobalEvents = Networking.createEvent<ClientToServerEvents, ServerToClientEvents>();
export const GlobalFunctions = Networking.createFunction<ClientToServerFunctions, ServerToClientFunctions>();
