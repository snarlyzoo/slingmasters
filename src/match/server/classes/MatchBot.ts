import { Players, Workspace } from "@rbxts/services";
import { MATCH_BOT_USER_IDS } from "match/server/constants";
import { MatchBotInstance } from "match/shared/types";

class MatchBot {
	readonly instance: MatchBotInstance;

	private character: Model | undefined;

	constructor() {
		const userId = MATCH_BOT_USER_IDS[math.random(0, MATCH_BOT_USER_IDS.size() - 1)];
		this.instance = {
			Name: Players.GetNameFromUserIdAsync(userId),
			UserId: userId,
			TeamColor: new BrickColor("Medium stone grey"),
		};
	}

	loadCharacterAsync(): Promise<Model> {
		print(`Loading character for bot ${this.instance.Name}`);
		return new Promise((resolve) => {
			this.character = Players.CreateHumanoidModelFromUserIdAsync(this.instance.UserId);
			this.character.Name = this.instance.Name;
			this.character.Parent = Workspace;

			const spawnLocation = Workspace.GetChildren()
				.filter((child) => child.IsA("SpawnLocation"))
				.find((spawnLocation) => spawnLocation.TeamColor === this.instance.TeamColor);
			if (spawnLocation) this.character.PivotTo(spawnLocation.CFrame);

			resolve(this.character);
		});
	}

	waitForFire(_: number): Promise<{ angle: number; power: number }> {
		return Promise.delay(math.random(1, 3)).andThen(() => {
			const angle = math.random(15, 75);
			const power = math.random(10, 100);
			return { angle, power };
		});
	}
}

export default MatchBot;
