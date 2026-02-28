import { Controller, OnStart } from "@flamework/core";
import { ReplicatedFirst, Workspace } from "@rbxts/services";
import { PriorityQueue } from "match/shared/classes/queues";
import { PROJECTILE_CONTROLLER_THREAD_COUNT } from "match/shared/constants";
import { ProjectileModifier } from "match/shared/types";

@Controller()
class ProjectileCaster implements OnStart {
	private actorFolder = new Instance("Folder");
	private projectileFolder = new Instance("Folder");

	private actorQueue = new PriorityQueue<Actor>(
		(a, b) => (a.GetAttribute("Tasks") as number) - (b.GetAttribute("Tasks") as number),
	);
	private idToActorMap = new Map<string, Actor>();

	onStart(): void {
		try {
			this.setupFolders();
			this.setupActors();
			task.defer(() => this.initializeActors());
		} catch (err) {
			warn(`Failed to initialize ProjectileCaster: ${err}`);
		}
	}

	castProjectile(
		id: string,
		origin: Vector3,
		direction: Vector3,
		raycastParams: RaycastParams,
		projectileModifier: ProjectileModifier,
	): void {
		const actor = this.actorQueue.dequeue();
		assert(actor, "No available actors to cast projectile");

		actor.SendMessage("castProjectile", id, origin, direction, raycastParams, projectileModifier);
		this.actorQueue.enqueue(actor);

		this.idToActorMap.set(id, actor);
		task.delay(projectileModifier.lifetime, () => this.idToActorMap.delete(id));
	}

	destroyProjectile(id: string): void {
		const actor = this.idToActorMap.get(id);
		assert(actor, `No actor found for projectile ID ${id}`);

		actor.SendMessage("destroyProjectile", id);
		this.idToActorMap.delete(id);
	}

	private setupFolders(): void {
		this.actorFolder.Name = "PROJECTILE_CASTER_ACTORS";
		this.actorFolder.Parent = ReplicatedFirst;

		this.projectileFolder.Name = "PROJECTILE_CASTER_VISUALS";
		this.projectileFolder.Parent = Workspace;
	}

	private setupActors(): void {
		const controllerPrefab = script.FindFirstChild("controller");
		assert(controllerPrefab && controllerPrefab.IsA("LocalScript"), "Controller script not found");

		for (let i = 0; i < PROJECTILE_CONTROLLER_THREAD_COUNT; i++) {
			const actor = new Instance("Actor");
			actor.Parent = this.actorFolder;

			const controller = controllerPrefab.Clone();
			controller.Disabled = false;
			controller.Parent = actor;

			actor.SetAttribute("Tasks", 0);
			this.actorQueue.enqueue(actor);
		}
	}

	private initializeActors(): void {
		const actors: Actor[] = [];
		for (let i = 0; i < PROJECTILE_CONTROLLER_THREAD_COUNT; i++) {
			const actor = this.actorQueue.dequeue();
			assert(actor, `Failed to dequeue actor at index ${i}`);
			actor.SendMessage("initialize", this.projectileFolder);
			actors.push(actor);
		}
		actors.forEach((actor) => this.actorQueue.enqueue(actor));
	}
}

export default ProjectileCaster;
