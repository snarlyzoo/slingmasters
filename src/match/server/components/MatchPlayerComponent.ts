import { OnStart } from "@flamework/core";
import { Component, BaseComponent } from "@flamework/components";
import { Events } from "match/server/network";
import { IMatchPlayer } from "match/server/types";

@Component()
class MatchPlayerComponent extends BaseComponent<{}, Player> implements OnStart, IMatchPlayer {
	onStart() {}

	async loadCharacterAsync(): Promise<Model> {
		const promise = Promise.fromEvent(this.instance.CharacterAdded);
		this.instance.LoadCharacterAsync();
		return promise;
	}

	waitForShot(timeout: number): Promise<{ angle: number; power: number }> {
		return new Promise((resolve, reject) => {
			const connection = Events.RequestShot.connect((player, angle, power) => {
				if (player === this.instance) {
					task.cancel(timer);
					connection.Disconnect();
					resolve({ angle, power });
				}
			});
			const timer = task.delay(timeout, () => {
				connection.Disconnect();
				reject("Timed out waiting for player to shoot");
			});
		});
	}
}

export default MatchPlayerComponent;
