import { atom } from "@rbxts/charm";
import { MatchStateType } from "shared/types";

export const matchStateTypeAtom = atom(MatchStateType.WaitingForPlayers);
export const matchPlayersAtom = atom<{ player1: Player; player2: Player } | undefined>(undefined);
