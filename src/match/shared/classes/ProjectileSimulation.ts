import { RunService, Workspace } from "@rbxts/services";
import { DEFAULT_PROJECTILE_MODIFIER, PROJECTILE_SIMULATION_MAX_TIME_PER_FRAME_FACTOR } from "match/shared/constants";
import { Projectile, ProjectileModifier } from "match/shared/types";
import { calculatePosition, calculateVelocity } from "match/shared/utils";
import { Queue } from "./queues";

class ProjectileSimulation {
	private queue = new Queue<Projectile>();

	private frameStartTick = 0;

	constructor(private readonly actor: Actor, private readonly folder: Folder) {
		this.actor.BindToMessage("castProjectile", (id, origin, direction, raycastParams, projectileModifier) =>
			this.onCastProjectile(id, origin, direction, raycastParams, projectileModifier),
		);
		this.actor.BindToMessage("destroyProjectile", (id) => this.destroyProjectileFromId(id));

		RunService.PreSimulation.Connect(() => this.onPreSimulation());
		RunService.PostSimulation.ConnectParallel((deltaTimeSim) => this.onPostSimulation(deltaTimeSim));
		RunService.PreRender.ConnectParallel(() => this.onPreRender());
	}

	private incrementTasks(value: number): void {
		this.actor.SetAttribute("Tasks", (this.actor.GetAttribute("Tasks") as number) + value);
	}

	private processProjectile(
		projectile: Projectile,
		impacted: Map<Projectile, RaycastResult>,
		destroyed: Set<Projectile>,
		positionUpdates: Map<Vector3Value, Vector3>,
	): void {
		const tick = os.clock();
		const deltaTime = tick - projectile.lastUpdateTick;
		const nextPosition = calculatePosition(
			projectile.position,
			projectile.velocity,
			projectile.acceleration,
			deltaTime,
		);

		const raycastResult = Workspace.Spherecast(
			projectile.position,
			projectile.radius,
			nextPosition.sub(projectile.position),
			projectile.raycastParams,
		);
		if (raycastResult) {
			impacted.set(projectile, raycastResult);
			destroyed.add(projectile);
			return;
		}

		if (tick - projectile.startTick >= projectile.lifetime) {
			destroyed.add(projectile);
			return;
		}

		if (projectile.positionValue) positionUpdates.set(projectile.positionValue, nextPosition);

		projectile.position = nextPosition;
		projectile.velocity = calculateVelocity(projectile.velocity, projectile.acceleration, deltaTime);
		projectile.lastUpdateTick = tick;

		this.queue.enqueue(projectile);
	}

	private destroyProjectile(projectile: Projectile): void {
		if (projectile.pvInstance) projectile.pvInstance.Destroy();
		if (projectile.positionValue) projectile.positionValue.Destroy();
		if (projectile.onImpactEvent) projectile.onImpactEvent.Destroy();
		if (projectile.onDestroyEvent) projectile.onDestroyEvent.Destroy();
		this.incrementTasks(-1);
	}

	private destroyProjectileFromId(id: string): void {
		const size = this.queue.size();
		for (let i = 0; i < size; i++) {
			const projectile = this.queue.dequeue();
			if (!projectile) {
				warn(`Failed to dequeue projectile at index ${i}`);
				continue;
			}
			if (projectile.id === id) {
				this.destroyProjectile(projectile);
				break;
			}
			this.queue.enqueue(projectile);
		}
	}

	private onCastProjectile(
		id: string,
		origin: Vector3,
		direction: Vector3,
		raycastParams: RaycastParams,
		projectileModifier: ProjectileModifier,
	): void {
		const { speed, acceleration, radius, lifetime } = projectileModifier;

		const tick = os.clock();
		const projectile: Projectile = {
			id,
			position: origin,
			velocity: direction.Unit.mul(speed),
			acceleration,
			radius,
			raycastParams,
			lifetime,
			startTick: tick,
			lastUpdateTick: tick,
			positionValue: projectileModifier?.positionValue,
			onImpactEvent: projectileModifier?.onImpactEvent,
		};

		if (projectileModifier?.pvInstance) {
			projectile.pvInstance = projectileModifier.pvInstance;
			projectile.pvInstance.Parent = this.folder;
		}

		this.queue.enqueue(projectile);
		this.incrementTasks(1);
	}

	private onPreSimulation(): void {
		this.frameStartTick = os.clock();
	}

	private onPostSimulation(deltaTimeSim: number): void {
		debug.profilebegin("ProjectileSimulation onPostSimulation");

		const tick = os.clock();
		const maxSimulationTime =
			(deltaTimeSim - (tick - this.frameStartTick)) * PROJECTILE_SIMULATION_MAX_TIME_PER_FRAME_FACTOR;

		const impacted = new Map<Projectile, RaycastResult>();
		const destroyed = new Set<Projectile>();
		const positionUpdates = new Map<Vector3Value, Vector3>();

		const size = this.queue.size();
		for (let i = 0; i < size; i++) {
			if (os.clock() - this.frameStartTick >= maxSimulationTime) {
				warn("Projectile simulation time exceeded, deferring remaining projectiles to next frame");
				break;
			}
			const projectile = this.queue.dequeue();
			if (!projectile) {
				warn(`Failed to dequeue projectile at index ${i}`);
				continue;
			}
			this.processProjectile(projectile, impacted, destroyed, positionUpdates);
		}

		debug.profileend();

		task.synchronize();

		for (const [projectile, raycastResult] of impacted)
			if (projectile.onImpactEvent) projectile.onImpactEvent.Fire(raycastResult);

		for (const projectile of destroyed) {
			if (projectile.onDestroyEvent) {
				projectile.onDestroyEvent.Fire();
				this.incrementTasks(-1);
			} else {
				this.destroyProjectile(projectile);
			}
		}

		for (const [positionValue, position] of positionUpdates) positionValue.Value = position;
	}

	private onPreRender(): void {
		debug.profilebegin("ProjectileSimulation onPreRender");

		const partList: BasePart[] = [];
		const cframeList: CFrame[] = [];

		const size = this.queue.size();
		for (let i = 0; i < size; i++) {
			const projectile = this.queue.dequeue();
			if (!projectile) {
				warn(`Failed to dequeue projectile at index ${i}`);
				continue;
			}

			const pvInstance = projectile.pvInstance;
			if (!pvInstance) continue;

			const cframe = CFrame.lookAt(projectile.position, projectile.position.add(projectile.velocity));
			if (pvInstance.IsA("BasePart")) {
				partList.push(pvInstance);
				cframeList.push(cframe);
			} else {
				pvInstance.PivotTo(cframe);
			}

			this.queue.enqueue(projectile);
		}

		debug.profileend();

		task.synchronize();

		if (partList.size() > 0) Workspace.BulkMoveTo(partList, cframeList);
	}
}

export default ProjectileSimulation;
