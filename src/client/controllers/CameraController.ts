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
	}

	orbitCameraAround(target: CFrame, offset: Vector3, angle: number, duration: number): Promise<void> {
		return new Promise<void>((resolve, reject, onCancel) => {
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

			onCancel(() => {
				connection.Disconnect();
				reject("Camera orbit cancelled");
			});
		});
	}
}

export default CameraController;
