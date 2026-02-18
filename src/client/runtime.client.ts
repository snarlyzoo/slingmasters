import { Flamework } from "@flamework/core";
import { mountUI } from "./ui";

Flamework.addPaths("src/client/components");
Flamework.addPaths("src/client/controllers");
Flamework.addPaths("src/shared/components");

Flamework.ignite();

mountUI();
