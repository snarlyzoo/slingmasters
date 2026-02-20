import { Controller, OnStart } from "@flamework/core";
import { Workspace } from "@rbxts/services";

@Controller()
class CameraController implements OnStart {
	readonly instance = new Instance("Camera");

	onStart() {
		this.instance.CameraType = Enum.CameraType.Scriptable;
		this.instance.Parent = Workspace;

		Workspace.CurrentCamera = this.instance;
	}
}

export default CameraController;
