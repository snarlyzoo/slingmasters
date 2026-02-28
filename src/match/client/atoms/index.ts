import { atom } from "@rbxts/charm";
import { MatchBotInstance, MatchStateType } from "match/shared/types";

export const matchStateTypeAtom = atom(MatchStateType.WaitingForPlayers);
export const matchPlayersAtom = atom<{ player1: Player; player2: Player | MatchBotInstance } | undefined>();
export const activePlayerAtom = atom<Player | MatchBotInstance | undefined>();

export const trajectoryPreviewAtom = atom<
	{ angle: number; power: number; projectileSpeed: number; projectileAcceleration: Vector3 } | undefined
>();
