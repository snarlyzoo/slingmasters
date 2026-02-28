import { Service, OnStart } from "@flamework/core";
import { HttpService, Workspace } from "@rbxts/services";
import { Events, Functions } from "match/server/network";
import { ProjectileRecord } from "match/server/types";
import WeaponComponent from "match/shared/components/WeaponComponent";

@Service()
class ProjectileService implements OnStart {
	private pendingProjectileFire = new Map<
		Player,
		{
			resolve: (value: { id: string; projectileRecord: ProjectileRecord }) => void;
			reject: (reason: string) => void;
			timer: thread;
			validate?: (record: ProjectileRecord) => string | undefined;
		}
	>();
	private pendingProjectileHitRegistration = new Map<
		string,
		{
			resolve: (value: {
				hitPosition: Vector3 | undefined;
				hitInstance: Instance | undefined;
				timestamp: number;
			}) => void;
			timer: thread;
		}
	>();

	onStart() {
		Functions.FireProjectile.setCallback((...args) => this.onFireProjectile(...args));

		Events.RegisterProjectileHit.connect((_, projectileId, hitPosition, hitInstance, timestamp) =>
			this.onRegisterProjectileHit(projectileId, hitPosition, hitInstance, timestamp),
		);
	}

	waitForProjectileFire(
		player: Player,
		timeout: number,
		validate?: (record: ProjectileRecord) => string | undefined,
	): Promise<{ id: string; projectileRecord: ProjectileRecord }> {
		return new Promise((resolve, reject, onCancel) => {
			const timer = task.delay(timeout, () => {
				this.pendingProjectileFire.delete(player);
				reject("Timed out waiting for projectile fire");
			});

			this.pendingProjectileFire.set(player, { resolve, reject, timer, validate });

			onCancel(() => {
				this.pendingProjectileFire.delete(player);
				task.cancel(timer);
			});
		});
	}

	waitForProjectileHitRegistration(
		id: string,
		weapon: WeaponComponent,
	): Promise<{ hitPosition: Vector3 | undefined; hitInstance: Instance | undefined; timestamp: number }> {
		return new Promise((resolve, _, onCancel) => {
			const timer = task.delay(weapon.attributes.ProjectileLifetime, () => {
				this.pendingProjectileHitRegistration.delete(id);
				resolve({ hitPosition: undefined, hitInstance: undefined, timestamp: Workspace.GetServerTimeNow() });
			});

			this.pendingProjectileHitRegistration.set(id, { resolve, timer });

			onCancel(() => {
				this.pendingProjectileHitRegistration.delete(id);
				task.cancel(timer);
			});
		});
	}

	private onFireProjectile(
		player: Player,
		origin: Vector3,
		forward: Vector3,
		angle: number,
		power: number,
		timestamp: number,
	) {
		const pending = this.pendingProjectileFire.get(player);
		if (!pending) return;

		const id = HttpService.GenerateGUID(false);

		if (!player.Character) {
			task.cancel(pending.timer);
			pending.reject("Character not found");
			this.pendingProjectileFire.delete(player);
			return undefined;
		}

		const raycastParams = new RaycastParams();
		raycastParams.FilterDescendantsInstances = [player.Character];
		raycastParams.FilterType = Enum.RaycastFilterType.Exclude;

		const projectileRecord: ProjectileRecord = {
			origin,
			forward,
			angle,
			power,
			raycastParams,
			timestamp,
		};

		if (pending.validate) {
			const error = pending.validate(projectileRecord);
			if (error) {
				task.cancel(pending.timer);
				pending.reject(error);
				this.pendingProjectileFire.delete(player);
				return undefined;
			}
		}

		task.cancel(pending.timer);
		pending.resolve({ id, projectileRecord });
		this.pendingProjectileFire.delete(player);

		return id;
	}

	private onRegisterProjectileHit(
		projectileId: string,
		hitPosition: Vector3,
		hitInstance: Instance,
		timestamp: number,
	) {
		const pending = this.pendingProjectileHitRegistration.get(projectileId);
		if (!pending) return;

		task.cancel(pending.timer);
		pending.resolve({ hitPosition, hitInstance, timestamp });
		this.pendingProjectileHitRegistration.delete(projectileId);
	}
}

export default ProjectileService;
