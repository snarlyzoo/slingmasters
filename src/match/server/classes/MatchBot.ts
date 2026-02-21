import { Players, Workspace } from "@rbxts/services";
import { MATCH_BOT_USER_IDS } from "match/server/constants";
import { IMatchPlayer } from "match/server/types";
import { MatchBotInstance } from "match/shared/types";
import { BotDifficulty } from "shared/types";

class MatchBot implements IMatchPlayer {
	readonly instance: MatchBotInstance;

	constructor(private readonly difficulty: BotDifficulty, teamColor: BrickColor) {
		const userId = MATCH_BOT_USER_IDS[math.random(0, MATCH_BOT_USER_IDS.size() - 1)];
		this.instance = {
			Name: `Bot_${userId}`,
			UserId: userId,
			TeamColor: teamColor,
		};
	}

	private character: Model | undefined;

	loadCharacterAsync(): Promise<Model> {
		return Promise.try(() => {
			this.instance.Name = Players.GetNameFromUserIdAsync(this.instance.UserId);

			this.character = Players.CreateHumanoidModelFromUserIdAsync(this.instance.UserId);
			this.character.Name = this.instance.Name;
			this.character.Parent = Workspace;

			const spawnLocation = Workspace.GetChildren()
				.filter((child) => child.IsA("SpawnLocation"))
				.find((spawnLocation) => spawnLocation.TeamColor === this.instance.TeamColor);
			if (spawnLocation) this.character.PivotTo(spawnLocation.CFrame);

			return this.character;
		});
	}

	waitForFire(timeout: number): Promise<{ angle: number; power: number }> {
		const thinkTime = math.min(math.random(1, 3), timeout - 0.5);
		return Promise.delay(thinkTime).andThen(() => {
			const angle = math.random(15, 75);
			const power = math.random(10, 100);
			return { angle, power };
		});
	}
}

export default MatchBot;
