import { Components } from "@flamework/components";
import { Controller, OnStart } from "@flamework/core";
import { HttpService, Players, RunService, TeleportService, Workspace } from "@rbxts/services";
import { activePlayerAtom, matchPlayersAtom, matchStateTypeAtom } from "match/client/atoms";
import { Events, Functions } from "match/client/network";
import WeaponComponent from "match/shared/components/WeaponComponent";
import { MatchBotInstance, MatchStateType, ProjectileModifier } from "match/shared/types";
import { findFirstChildWithTag } from "match/shared/utils";
import CameraController from "./CameraController";
import ShotInputController from "./ShotInputController";
import ProjectileController from "./ProjectileController";

@Controller()
class MatchController implements OnStart {
	constructor(
		private readonly components: Components,
		private readonly cameraController: CameraController,
		private readonly shotInputController: ShotInputController,
		private readonly projectileController: ProjectileController,
	) {}

	private isFirstTurn = true;

	onStart() {
		try {
			this.reportMatchId();
		} catch (err) {
			warn(`Failed to report match ID: ${err}`);
		}

		Events.MatchStarted.connect((player1, player2) => this.onMatchStarted(player1, player2));
		Events.TurnStarted.connect((player) => this.onTurnStarted(player));

		Events.ProjectileFired.connect((...args) => this.onProjectileFired(...args));
		Events.ProjectileHit.connect((projectileId) => this.onProjectileHit(projectileId));
	}

	private async playLocalTurn(character: Model, weapon: WeaponComponent) {
		const { angle, power } = await this.shotInputController.getShotInput(weapon);

		const localProjectileId = HttpService.GenerateGUID(false) + "__local";

		const pivot = character.GetPivot();
		const origin = pivot.Position;
		const direction = pivot.LookVector.mul(math.cos(angle)).add(Vector3.yAxis.mul(math.sin(angle)));

		const raycastParams = new RaycastParams();
		raycastParams.FilterDescendantsInstances = [character];
		raycastParams.FilterType = Enum.RaycastFilterType.Exclude;

		const pvInstance = weapon.instance.Projectile.Value.Clone();
		const positionValue = new Instance("Vector3Value");
		const onImpactEvent = new Instance("BindableEvent");
		const onDestroyEvent = new Instance("BindableEvent");

		const projectileModifier: ProjectileModifier = {
			speed: power * weapon.attributes.ProjectileSpeed,
			acceleration: weapon.attributes.ProjectileAcceleration,
			radius: weapon.attributes.ProjectileRadius,
			lifetime: weapon.attributes.ProjectileLifetime,
			pvInstance,
			positionValue,
			onImpactEvent,
			onDestroyEvent,
		};
		this.projectileController.castProjectile(
			localProjectileId,
			origin,
			direction,
			raycastParams,
			projectileModifier,
		);

		this.cameraController.setTrackingVector3Value(positionValue);

		const serverProjectileId = await Functions.FireProjectile.invoke(
			origin,
			direction,
			angle,
			power,
			Workspace.GetServerTimeNow(),
		);
		if (serverProjectileId === undefined) {
			this.projectileController.destroyProjectile(localProjectileId);
			throw "No projectile ID returned from server";
		}

		onImpactEvent.Event.Connect(async (raycastResult: RaycastResult) => {
			Events.RegisterProjectileHit.fire(
				serverProjectileId,
				raycastResult.Position,
				raycastResult.Instance,
				Workspace.GetServerTimeNow(),
			);
		});

		onDestroyEvent.Event.Connect(() => {
			positionValue.Destroy();
			onImpactEvent.Destroy();
			onDestroyEvent.Destroy();
		});
	}

	private reportMatchId() {
		const raw = TeleportService.GetLocalPlayerTeleportData() as { matchId: string } | undefined;
		if (raw?.matchId !== undefined) {
			Events.ReportMatchId(raw.matchId);
		} else if (RunService.IsStudio()) {
			print("Running in Studio, using mock match ID");
			Events.ReportMatchId("123456789");
		} else {
			throw "No matchId found in teleport data";
		}
	}

	private getWeaponOnCharacter(character: Model): WeaponComponent {
		const weaponInstance = findFirstChildWithTag(character, "Weapon") as Tool;
		assert(weaponInstance, "Weapon not found on character");

		const weapon = this.components.getComponent<WeaponComponent>(weaponInstance);
		assert(weapon, "Weapon component not found on weapon instance");

		return weapon;
	}

	private onMatchStarted(player1: Player, player2: Player | MatchBotInstance) {
		matchPlayersAtom({ player1, player2 });
		matchStateTypeAtom(MatchStateType.Countdown);
	}

	private async onTurnStarted(player: Player | MatchBotInstance) {
		try {
			const matchStateType = matchStateTypeAtom();
			if (matchStateType === MatchStateType.Countdown) {
				matchStateTypeAtom(MatchStateType.InProgress);
			} else if (matchStateType !== MatchStateType.InProgress) {
				throw "Match is not in a valid state for a turn to start";
			}

			const matchPlayers = matchPlayersAtom();
			assert(matchPlayers, "Match players not found");

			const { player1, player2 } = matchPlayers;
			const [activePlayer, otherPlayer] =
				player.UserId === player1.UserId ? [player1, player2] : [player2, player1];

			activePlayerAtom(activePlayer);

			const activePlayerCharacter = activePlayer.Character;
			assert(activePlayerCharacter, `Character not found for ${activePlayer.Name}`);

			const otherPlayerCharacter = otherPlayer.Character;
			assert(otherPlayerCharacter, `Character not found for ${otherPlayer.Name}`);

			this.cameraController.setViewOffset(player1 === Players.LocalPlayer);

			const activePlayerPosition = activePlayerCharacter.GetPivot().Position;
			if (this.isFirstTurn) {
				await this.cameraController.playFirstTurnTransition(
					activePlayerPosition,
					otherPlayerCharacter.GetPivot().Position,
				);
			} else {
				await this.cameraController.playTurnTransition(activePlayerPosition);
			}
			this.isFirstTurn = false;

			if (activePlayer === Players.LocalPlayer)
				this.playLocalTurn(activePlayerCharacter, this.getWeaponOnCharacter(activePlayerCharacter));
		} catch (err) {
			warn(`Failed to play turn: ${err}`);
		}
	}

	private onProjectileFired(
		player: Player | MatchBotInstance,
		weaponInstance: Tool,
		projectileId: string,
		origin: Vector3,
		forward: Vector3,
		angle: number,
		power: number,
	) {
		const character = player.Character;
		assert(character, `Character not found for ${player.Name}`);

		const direction = forward.mul(math.cos(angle)).add(Vector3.yAxis.mul(math.sin(angle)));

		const raycastParams = new RaycastParams();
		raycastParams.FilterDescendantsInstances = [character];
		raycastParams.FilterType = Enum.RaycastFilterType.Exclude;

		const weapon = this.components.getComponent<WeaponComponent>(weaponInstance);
		assert(weapon, "Weapon component not found on weapon instance");

		const pvInstance = weapon.instance.Projectile.Value.Clone();
		const positionValue = new Instance("Vector3Value");
		const onDestroyEvent = new Instance("BindableEvent");

		const projectileModifier: ProjectileModifier = {
			speed: power * weapon.attributes.ProjectileSpeed,
			acceleration: weapon.attributes.ProjectileAcceleration,
			radius: weapon.attributes.ProjectileRadius,
			lifetime: weapon.attributes.ProjectileLifetime,
			pvInstance,
			positionValue,
			onDestroyEvent,
		};
		this.projectileController.castProjectile(projectileId, origin, direction, raycastParams, projectileModifier);

		this.cameraController.setTrackingVector3Value(positionValue);

		onDestroyEvent.Event.Connect(() => {
			positionValue.Destroy();
			onDestroyEvent.Destroy();
		});
	}

	private onProjectileHit(projectileId: string) {
		this.projectileController.destroyProjectile(projectileId);
	}
}

export default MatchController;
