import { Players, Workspace } from "@rbxts/services";
import { MATCH_BOT_USER_IDS } from "match/server/constants";
import { IMatchPlayer } from "match/server/types";
import { MatchBotInstance } from "match/shared/types";
import { BotDifficulty } from "shared/types";

class MatchBot implements IMatchPlayer {
	readonly instance: MatchBotInstance;

	forward = new Vector3();

	constructor(private readonly difficulty: BotDifficulty, teamColor: BrickColor) {
		const userId = MATCH_BOT_USER_IDS[math.random(0, MATCH_BOT_USER_IDS.size() - 1)];
		this.instance = {
			Name: `Bot_${userId}`,
			UserId: userId,
			TeamColor: teamColor,
			Character: undefined,
		};
	}

	loadCharacterAsync(): Promise<Model> {
		return Promise.try(() => {
			this.instance.Name = Players.GetNameFromUserIdAsync(this.instance.UserId);

			this.instance.Character = Players.CreateHumanoidModelFromUserIdAsync(this.instance.UserId);
			this.instance.Character.Name = this.instance.Name;
			this.instance.Character.Parent = Workspace;

			const spawnLocation = Workspace.GetChildren()
				.filter((child) => child.IsA("SpawnLocation"))
				.find((spawnLocation) => spawnLocation.TeamColor === this.instance.TeamColor);
			if (spawnLocation) this.instance.Character.PivotTo(CFrame.lookAlong(spawnLocation.Position, this.forward));

			return this.instance.Character;
		});
	}

	waitForShot(timeout: number): Promise<{ angle: number; power: number }> {
		const thinkTime = math.min(math.random(3, 8), timeout - 0.5);
		return Promise.delay(thinkTime).andThen(() => {
			const angle = math.rad(math.random(10, 45));
			const power = math.random(75, 100) / 100;
			return { angle, power };
		});
	}
}

export default MatchBot;
