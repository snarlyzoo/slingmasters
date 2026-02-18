import { Controller, OnStart } from "@flamework/core";
import { Players, RunService, Workspace } from "@rbxts/services";
import { Events } from "client/network";

const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

@Controller()
class CameraController implements OnStart {
	readonly instance = new Instance("Camera");

	onStart() {
		this.instance.CameraType = Enum.CameraType.Scriptable;
		this.instance.Parent = Workspace;

		Workspace.CurrentCamera = this.instance;

		Events.MatchStarted.connect((player1, player2, countdown) => this.onMatchStarted(player1, player2, countdown));
	}

	private orbitCameraAround(target: CFrame, offset: Vector3, angle: number, duration: number): Promise<void> {
		return new Promise<void>((resolve) => {
			const worldOffset = target.VectorToWorldSpace(offset);

			const begin = os.clock();
			const connection = RunService.RenderStepped.Connect(() => {
				const elapsed = os.clock() - begin;
				const alpha = math.clamp(elapsed / duration, 0, 1);

				const easedAlpha = easeInOutQuad(alpha);
				const currentAngle = angle * easedAlpha;

				const cameraPosition = target.Position.add(
					CFrame.fromAxisAngle(Vector3.yAxis, math.rad(currentAngle)).VectorToWorldSpace(worldOffset),
				);
				this.instance.CFrame = CFrame.lookAt(cameraPosition, target.Position);

				if (elapsed >= duration) {
					connection.Disconnect();
					resolve();
				}
			});
		});
	}

	private async onMatchStarted(player1: Player, player2: Player, countdown: number) {
		const localPlayer = Players.LocalPlayer;
		const otherPlayer = localPlayer === player1 ? player2 : player1;

		const orbitCameraAroundCharacter = async (player: Player) => {
			try {
				const character = player.Character;
				assert(character, "Character not found");
				await this.orbitCameraAround(character.GetPivot(), new Vector3(5, 0, -5), 90, countdown / 3);
			} catch (err) {
				warn(`Failed to orbit camera around ${player.Name}: ${err}`);
				await Promise.delay(countdown / 3);
			}
		};
		await orbitCameraAroundCharacter(otherPlayer);
		await orbitCameraAroundCharacter(localPlayer);
	}
}

export default CameraController;
