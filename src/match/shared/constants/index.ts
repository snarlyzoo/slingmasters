import { Workspace } from "@rbxts/services";

export const PROJECTILE_CONTROLLER_THREAD_COUNT = 8;
export const PROJECTILE_SIMULATION_MAX_TIME_PER_FRAME_FACTOR = 0.5;
export const DEFAULT_PROJECTILE_MODIFIER = {
	speed: 100,
	acceleration: new Vector3(0, -Workspace.Gravity, 0),
	radius: 0.5,
	lifetime: 10,
} as const;
