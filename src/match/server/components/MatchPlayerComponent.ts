import { Component, BaseComponent, Components } from "@flamework/components";
import { Workspace } from "@rbxts/services";
import { MAX_ANGLE_ERROR, MAX_ORIGIN_ERROR, PING_ERROR_TOLERANCE } from "match/server/constants";
import { IMatchPlayer, ProjectileRecord } from "match/server/types";
import ProjectileService from "match/server/services/ProjectileService";
import WeaponComponent from "match/shared/components/WeaponComponent";
import { calculatePosition, findFirstChildWithTag } from "match/shared/utils";

@Component()
class MatchPlayerComponent extends BaseComponent<{}, Player> implements IMatchPlayer {
	constructor(private readonly components: Components, private readonly projectileService: ProjectileService) {
		super();
	}

	forward = new Vector3();

	private weapon!: WeaponComponent;

	async loadCharacterAsync(): Promise<Model> {
		const promise = Promise.fromEvent(this.instance.CharacterAdded).andThen((character) => {
			const backpack = this.instance.FindFirstChildOfClass("Backpack");
			assert(backpack, "Backpack not found");

			const weaponInstance = findFirstChildWithTag(backpack, "Weapon") as Tool;
			assert(weaponInstance, "Weapon not found in backpack");

			const weapon = this.components.getComponent<WeaponComponent>(weaponInstance);
			assert(weapon, "Weapon component not found on weapon instance");

			weapon.instance.Parent = character;
			this.weapon = weapon;

			character.PivotTo(CFrame.lookAlong(character.GetPivot().Position, this.forward));

			return character;
		});
		this.instance.LoadCharacterAsync();
		return promise;
	}

	waitForProjectileFire(timeout: number): Promise<{ id: string; projectileRecord: ProjectileRecord }> {
		return this.projectileService.waitForProjectileFire(this.instance, timeout, (record) => {
			const character = this.instance.Character;
			if (!character) return "Character not found";

			if (record.origin.sub(character.GetPivot().Position).Magnitude > MAX_ORIGIN_ERROR)
				return "Projectile origin is too far from character position";

			if (record.forward.Dot(this.forward) > MAX_ANGLE_ERROR)
				return "Projectile forward is too different from character forward";

			const serverTimestamp = Workspace.GetServerTimeNow();
			if (
				record.timestamp > serverTimestamp ||
				serverTimestamp - record.timestamp > this.instance.GetNetworkPing() + PING_ERROR_TOLERANCE
			)
				return "Projectile timestamp is too far from server time";

			return undefined;
		});
	}

	waitForProjectileHitRegistration(
		id: string,
		projectileRecord: ProjectileRecord,
		otherCharacter: Model,
	): Promise<{ hit: boolean; damage: number }> {
		const weapon = this.getWeapon();
		return this.projectileService
			.waitForProjectileHitRegistration(id, weapon)
			.andThen(({ hitPosition, hitInstance, timestamp }) => {
				if (!hitPosition || !hitInstance) return { hit: false, damage: 0 };

				const hitCharacter = hitInstance?.Parent;
				const humanoid = hitCharacter?.FindFirstChildOfClass("Humanoid");
				if (hitCharacter && humanoid && hitCharacter === otherCharacter) {
					const serverTimestamp = Workspace.GetServerTimeNow();
					if (
						timestamp > serverTimestamp ||
						serverTimestamp - timestamp > this.instance.GetNetworkPing() + PING_ERROR_TOLERANCE
					)
						throw "Projectile hit timestamp is too far from server time";

					const position = projectileRecord.origin;
					const speed = projectileRecord.power * weapon.attributes.ProjectileSpeed;
					const velocity = projectileRecord.forward
						.mul(math.cos(projectileRecord.angle) * speed)
						.add(Vector3.yAxis.mul(math.sin(projectileRecord.angle) * speed));
					const acceleration = weapon.attributes.ProjectileAcceleration;
					const t = timestamp - projectileRecord.timestamp;
					const serverHitPosition = calculatePosition(position, velocity, acceleration, t);
					if (hitPosition.sub(serverHitPosition).Magnitude > MAX_ORIGIN_ERROR)
						throw "Projectile hit position is too far from server calculated position";

					return { hit: true, damage: 25 }; // TODO: Calculate damage based on angle/power/etc.
				}

				return { hit: false, damage: 0 };
			});
	}

	getWeapon(): WeaponComponent {
		assert(this.weapon, "Weapon not loaded yet");
		return this.weapon;
	}
}

export default MatchPlayerComponent;
