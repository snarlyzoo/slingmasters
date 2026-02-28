import { Components } from "@flamework/components";
import { HttpService, Players, ServerStorage, Workspace } from "@rbxts/services";
import { MATCH_BOT_USER_IDS } from "match/server/constants";
import { IMatchPlayer, ProjectileRecord } from "match/server/types";
import WeaponComponent from "match/shared/components/WeaponComponent";
import { MatchBotInstance } from "match/shared/types";
import { findFirstChildWithTag } from "match/shared/utils";
import { BotDifficulty } from "shared/types";

class MatchBot implements IMatchPlayer {
	readonly instance: MatchBotInstance;

	forward = new Vector3();

	private weapon!: WeaponComponent;

	constructor(private readonly components: Components, private difficulty: BotDifficulty, teamColor: BrickColor) {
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
			const name = Players.GetNameFromUserIdAsync(this.instance.UserId);

			const character = Players.CreateHumanoidModelFromUserIdAsync(this.instance.UserId);
			character.Name = name;
			character.Parent = Workspace;

			task.spawn(() => {
				const oldAnimateScript = character.WaitForChild("Animate", 5);
				if (oldAnimateScript) oldAnimateScript.Destroy();

				const animateScriptPrefab = ServerStorage.FindFirstChild("Animate") as Script;
				assert(animateScriptPrefab, "Animate script not found in ServerStorage");

				const animateScript = animateScriptPrefab.Clone();
				animateScript.Enabled = true;
				animateScript.Parent = character;
			});

			const weaponPrefab = findFirstChildWithTag(ServerStorage, "Weapon") as Tool;
			assert(weaponPrefab, "Weapon not found in ServerStorage");

			const weaponInstance = weaponPrefab.Clone();
			weaponInstance.Parent = character;

			const weapon = this.components.getComponent<WeaponComponent>(weaponInstance);
			assert(weapon, "Weapon component not found on prefab");

			const spawnLocation = Workspace.GetChildren()
				.filter((child) => child.IsA("SpawnLocation"))
				.find((spawnLocation) => spawnLocation.TeamColor === this.instance.TeamColor);
			if (spawnLocation) character.PivotTo(CFrame.lookAlong(spawnLocation.Position, this.forward));

			this.instance.Name = name;
			this.instance.Character = character;
			this.weapon = weapon;

			return character;
		});
	}

	waitForProjectileFire(timeout: number): Promise<{ id: string; projectileRecord: ProjectileRecord }> {
		const thinkTime = math.min(math.random(3, 8), timeout - 0.5);
		return Promise.delay(thinkTime).andThen(() => {
			const id = HttpService.GenerateGUID(false);

			// TODO: Implement different bot difficulties by adjusting the randomness of the angle and power based on the difficulty level
			const angle = math.rad(math.random(10, 45));
			const power = math.random(75, 100) / 100;

			assert(this.instance.Character, "Character not found");

			const raycastParams = new RaycastParams();
			raycastParams.FilterDescendantsInstances = [this.instance.Character];
			raycastParams.FilterType = Enum.RaycastFilterType.Exclude;

			const projectileRecord = {
				origin: this.instance.Character.GetPivot().Position,
				forward: this.forward,
				angle,
				power,
				raycastParams,
				timestamp: Workspace.GetServerTimeNow(),
			};

			return { id, projectileRecord };
		});
	}

	waitForProjectileHitRegistration(
		id: string,
		projectileRecord: ProjectileRecord,
		otherCharacter: Model,
	): Promise<{ hit: boolean; damage: number }> {
		return new Promise((resolve) => {
			task.delay(1, () => {
				resolve({ hit: true, damage: 25 }); // TODO: Implement hit detection and damage calculation based on the projectile record and otherCharacter position
				// For now, we just assume the bot always hits with a fixed damage after a short delay to simulate thinking time
				// In a real implementation, you would perform a raycast or use the projectile's trajectory to determine if it hits the otherCharacter and calculate damage accordingly
				// You could also adjust the hit chance and damage based on the bot's difficulty level
				// For example, an easy bot might have a larger random variation in the projectile's angle and power, while a hard bot would be more precise
				// You could also factor in the distance to the target and other environmental factors to make it more realistic
				// The possibilities are endless!
			});
		});
	}

	getWeapon(): WeaponComponent {
		assert(this.weapon, "Weapon not loaded yet");
		return this.weapon;
	}

	destroy() {
		this.instance.Character?.Destroy();
	}
}

export default MatchBot;
