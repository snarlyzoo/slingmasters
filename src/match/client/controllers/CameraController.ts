import { Controller, OnStart } from "@flamework/core";
import { TweenService, Workspace } from "@rbxts/services";
import { CAMERA_FIELD_OF_VIEW, CAMERA_VIEW_DISTANCE } from "match/client/constants";

@Controller()
class CameraController implements OnStart {
	readonly instance = new Instance("Camera");

	private viewOffset = new Vector3(0, 0, -CAMERA_VIEW_DISTANCE);

	onStart() {
		this.instance.CameraType = Enum.CameraType.Scriptable;
		this.instance.FieldOfView = CAMERA_FIELD_OF_VIEW;
		this.instance.Parent = Workspace;

		Workspace.CurrentCamera = this.instance;
	}

	playFirstTurnTransition(activePlayerPosition: Vector3, otherPlayerPosition: Vector3): Promise<void> {
		return new Promise((resolve, _, onCancel) => {
			let activeTween: Tween | undefined;
			onCancel(() => activeTween?.Cancel());

			this.instance.CFrame = CFrame.lookAt(otherPlayerPosition.add(this.viewOffset.mul(2)), otherPlayerPosition);

			activeTween = TweenService.Create(this.instance, new TweenInfo(1), {
				CFrame: CFrame.lookAt(otherPlayerPosition.add(this.viewOffset), otherPlayerPosition),
			});
			activeTween.Play();
			Promise.fromEvent(activeTween.Completed).andThen(() => {
				activeTween = TweenService.Create(this.instance, new TweenInfo(1), {
					CFrame: CFrame.lookAt(activePlayerPosition.add(this.viewOffset), activePlayerPosition),
				});
				activeTween.Play();
				Promise.fromEvent(activeTween.Completed).andThen(() => resolve());
			});
		});
	}

	playTurnTransition(playerPosition: Vector3): Promise<void> {
		return new Promise((resolve, _, onCancel) => {
			const tween = TweenService.Create(this.instance, new TweenInfo(1), {
				CFrame: CFrame.lookAt(playerPosition.add(this.viewOffset), playerPosition),
			});
			tween.Play();
			Promise.fromEvent(tween.Completed).andThen(() => resolve());
			onCancel(() => tween.Cancel());
		});
	}

	setViewOffset(isLocalPlayerPlayer1: boolean) {
		this.viewOffset = new Vector3(0, 0, isLocalPlayerPlayer1 ? -CAMERA_VIEW_DISTANCE : CAMERA_VIEW_DISTANCE);
	}
}

export default CameraController;
