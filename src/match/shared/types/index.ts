export enum MatchStateType {
	WaitingForPlayers,
	Countdown,
	InProgress,
}

export type MatchBotInstance = {
	Name: string;
	readonly UserId: number;
	TeamColor: BrickColor;
	Character: Model | undefined;
};

export interface WeaponComponentAttributes {
	ProjectileSpeed: number;
	ProjectileAcceleration: Vector3;
	ProjectileRadius: number;
	ProjectileLifetime: number;
}

export interface WeaponComponentInstance extends Tool {
	Projectile: ObjectValue & {
		Value: PVInstance;
	};
}

export interface Projectile {
	id: string;
	position: Vector3;
	velocity: Vector3;
	acceleration: Vector3;
	radius: number;
	raycastParams: RaycastParams;
	lifetime: number;
	startTick: number;
	lastUpdateTick: number;
	pvInstance?: PVInstance;
	positionValue?: Vector3Value;
	onImpactEvent?: BindableEvent<(raycastResult: RaycastResult) => void>;
	onDestroyEvent?: BindableEvent<() => void>;
}

export interface ProjectileModifier {
	speed: number;
	acceleration: Vector3;
	radius: number;
	lifetime: number;
	pvInstance?: PVInstance;
	positionValue?: Vector3Value;
	onImpactEvent?: BindableEvent<(raycastResult: RaycastResult) => void>;
	onDestroyEvent?: BindableEvent<() => void>;
}
