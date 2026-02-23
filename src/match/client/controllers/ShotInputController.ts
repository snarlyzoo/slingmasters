import { Controller, OnStart } from "@flamework/core";
import { UserInputService } from "@rbxts/services";
import { trajectoryPreviewAtom } from "match/client/atoms";
import { MAX_SHOT_DRAG_SCALE, MIN_SHOT_DRAG_DISTANCE } from "match/client/constants";
import CameraController from "./CameraController";

@Controller()
class ShotInputController implements OnStart {
	constructor(private readonly cameraController: CameraController) {}

	onStart() {}

	getShotInput(): Promise<{ angle: number; power: number }> {
		return new Promise((resolve, _, onCancel) => {
			const connections: RBXScriptConnection[] = [];
			const cleanup = () => {
				trajectoryPreviewAtom(undefined);
				connections.forEach((conn) => conn.Disconnect());
			};

			let touchStarted = false;
			const startConn = UserInputService.TouchStarted.Connect((touch, processed) => {
				if (processed || touchStarted) return;
				touchStarted = true;

				const startPosition = touch.Position;
				const moveConn = UserInputService.TouchMoved.Connect((moveTouch, moveProcessed) => {
					if (moveProcessed || moveTouch !== touch) return;
					trajectoryPreviewAtom(this.calculateShot(startPosition, moveTouch.Position));
				});
				const endConn = UserInputService.TouchEnded.Connect((endTouch, endProcessed) => {
					if (endProcessed || endTouch !== touch) return;

					const { angle, power } = this.calculateShot(startPosition, endTouch.Position);
					if (power > 0) {
						resolve({ angle, power });
						cleanup();
					}
				});
				connections.push(moveConn, endConn);
			});
			connections.push(startConn);

			onCancel(cleanup);
		});
	}

	private calculateShot(startPosition: Vector3, endPosition: Vector3): { angle: number; power: number } {
		const delta = endPosition.sub(startPosition);
		if (delta.Magnitude < MIN_SHOT_DRAG_DISTANCE) return { angle: 0, power: 0 };
		return {
			angle: math.atan2(delta.Y, -delta.X),
			power: math.min(delta.Magnitude / this.calculateMaxDragDistance(), 1),
		};
	}

	private calculateMaxDragDistance(): number {
		return this.cameraController.instance.ViewportSize.X * MAX_SHOT_DRAG_SCALE;
	}
}

export default ShotInputController;
