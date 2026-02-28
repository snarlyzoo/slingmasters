//!native
export function calculatePosition(x: Vector3, v: Vector3, a: Vector3, t: number): Vector3 {
	return x.add(v.mul(t)).add(a.mul(0.5 * t * t));
}

export function calculateVelocity(v: Vector3, a: Vector3, t: number): Vector3 {
	return v.add(a.mul(t));
}

export function findFirstChildWithTag(parent: Instance, tag: string): Instance | undefined {
	return parent.GetChildren().find((child) => child.HasTag(tag));
}
