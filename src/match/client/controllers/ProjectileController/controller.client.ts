import ProjectileSimulation from "match/shared/classes/ProjectileSimulation";

const actor = script.Parent as Actor;
actor.BindToMessage("initialize", (folder: Folder) => {
	new ProjectileSimulation(actor, folder);
});
