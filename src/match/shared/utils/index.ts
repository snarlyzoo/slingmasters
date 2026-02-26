//!native
import { Workspace } from "@rbxts/services";
import { PROJECTILE_STUDS_PER_SECOND } from "match/shared/constants";

export function computeProjectileState(
	origin: Vector3,
	forward: Vector3,
	angle: number,
	power: number,
	t: number,
): { position: Vector3; velocity: Vector3 } {
	const speed = power * PROJECTILE_STUDS_PER_SECOND;

	const velocity = forward.mul(math.cos(angle) * speed).add(Vector3.yAxis.mul(math.sin(angle) * speed));
	const acceleration = new Vector3(0, -Workspace.Gravity, 0);

	return {
		position: calculatePosition(origin, velocity, acceleration, t),
		velocity: calculateVelocity(velocity, acceleration, t),
	};
}

export function calculatePosition(x: Vector3, v: Vector3, a: Vector3, t: number): Vector3 {
	return x.add(v.mul(t)).add(a.mul(0.5 * t * t));
}

export function calculateVelocity(v: Vector3, a: Vector3, t: number): Vector3 {
	return v.add(a.mul(t));
}

/**
export function estimateFlightDuration(origin: Vector3, angle: number, power: number, floorY: number): number {
	const a = -0.5 * Workspace.Gravity;
	const b = math.sin(angle) * power * PROJECTILE_STUDS_PER_SECOND;
	const c = origin.Y - floorY;

	const roots = quadraticFormula(a, b, c);
	const positiveRoots = roots.filter((root) => root > 0);
	if (positiveRoots.size() === 0) return 0;
	return math.max(...positiveRoots);
}

export function quadraticFormula(a: number, b: number, c: number): number[] {
	const discriminant = b * b - 4 * a * c;
	if (discriminant < 0) {
		return [];
	} else if (discriminant === 0) {
		return [-b / (2 * a)];
	} else {
		const sqrtDisc = math.sqrt(discriminant);
		return [(-b + sqrtDisc) / (2 * a), (-b - sqrtDisc) / (2 * a)];
	}
}
*/
