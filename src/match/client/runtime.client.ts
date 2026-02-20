import { Flamework } from "@flamework/core";
import { mountUI } from "./ui";

Flamework.addPaths("src/match/client/components");
Flamework.addPaths("src/match/client/controllers");
Flamework.addPaths("src/match/shared/components");

Flamework.ignite();

mountUI();
