import { Service, OnTick } from "@flamework/core";
import { HttpService, Workspace } from "@rbxts/services";
import { PROJECTILE_LIFETIME, PROJECTILE_SPHERECAST_RADIUS } from "match/shared/constants";
import { Projectile } from "match/shared/types";
import { computeProjectileState } from "match/shared/utils";

interface ServerProjectile extends Projectile {
	resolve: (result: RaycastResult | undefined) => void;
}

@Service()
class ProjectileService implements OnTick {
	private projectiles = new Map<string, ServerProjectile>();

	onTick(dt: number) {
		for (const [id, projectile] of this.projectiles) {
			const { position, velocity } = computeProjectileState(
				projectile.origin,
				projectile.forward,
				projectile.angle,
				projectile.power,
				projectile.t,
			);

			const raycastResult = Workspace.Spherecast(
				position,
				PROJECTILE_SPHERECAST_RADIUS,
				velocity.mul(dt),
				projectile.raycastParams,
			);
			if (raycastResult) {
				projectile.resolve(raycastResult);
				this.projectiles.delete(id);
			}

			if (projectile.t >= PROJECTILE_LIFETIME) {
				projectile.resolve(undefined);
				this.projectiles.delete(id);
			}
			projectile.t += dt;
		}
	}

	simulateProjectile(
		origin: Vector3,
		forward: Vector3,
		angle: number,
		power: number,
		raycastParams: RaycastParams,
	): { id: string; promise: Promise<RaycastResult | undefined> } {
		const id = HttpService.GenerateGUID(false);
		const promise = new Promise<RaycastResult | undefined>((resolve) =>
			this.projectiles.set(id, {
				origin,
				forward,
				angle,
				power,
				t: 0,
				raycastParams,
				resolve,
			}),
		);
		return { id, promise };
	}
}

export default ProjectileService;
