import WeaponComponent from "match/shared/components/WeaponComponent";
import { MatchBotInstance } from "match/shared/types";

export interface IMatchPlayer {
	readonly instance: Player | MatchBotInstance;
	forward: Vector3;
	loadCharacterAsync(): Promise<Model>;
	waitForProjectileFire(timeout: number): Promise<{ id: string; projectileRecord: ProjectileRecord }>;
	waitForProjectileHitRegistration(
		id: string,
		projectileRecord: ProjectileRecord,
		targetCharacter: Model,
	): Promise<{ hit: boolean; damage: number }>;
	getWeapon(): WeaponComponent;
}

export interface ProjectileRecord {
	origin: Vector3;
	forward: Vector3;
	angle: number;
	power: number;
	raycastParams: RaycastParams;
	timestamp: number;
}
