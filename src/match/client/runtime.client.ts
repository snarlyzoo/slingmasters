import { Flamework } from "@flamework/core";
import { StarterGui } from "@rbxts/services";
import { mountUI } from "./ui";

Flamework.addPaths("src/match/client/components");
Flamework.addPaths("src/match/client/controllers");
Flamework.addPaths("src/match/shared/components");

Flamework.ignite();

StarterGui.SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false);
StarterGui.SetCoreGuiEnabled(Enum.CoreGuiType.Health, false);

const disableResetButton = () => {
	const [success] = pcall(() => StarterGui.SetCore("ResetButtonCallback", false));
	if (!success) task.delay(1, disableResetButton);
};
disableResetButton();

mountUI();
