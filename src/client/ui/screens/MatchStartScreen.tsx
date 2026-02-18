import { useFlameworkDependency } from "@rbxts/flamework-react-utils";
import React, { useEffect, useMemo, useState } from "@rbxts/react";
import { Players } from "@rbxts/services";
import CameraController from "client/controllers/CameraController";
import { MatchStartData } from "shared/types";

const MatchStartScreen = ({ player1, player2, countdown }: MatchStartData): React.Element => {
	const [timer, setTimer] = useState(countdown);

	const cameraController = useFlameworkDependency<CameraController>();

	const [localPlayer, otherPlayer] = useMemo(() => {
		return Players.LocalPlayer === player1 ? [player1, player2] : [player2, player1];
	}, []);
	const [currentPlayer, setCurrentPlayer] = useState(otherPlayer);

	useEffect(() => {
		let cancelled = false;
		task.spawn(async () => {
			let remaining = countdown;
			while (remaining > 0 && !cancelled) {
				await Promise.delay(1);
				setTimer(--remaining);
			}
		});
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		const orbitCameraAroundPlayer = (player: Player) => {
			setCurrentPlayer(player);
			return Promise.try(() => {
				const character = player.Character;
				assert(character, "Character not found");
				return cameraController.orbitCameraAround(
					character.GetPivot(),
					new Vector3(5, 0, -5),
					90,
					countdown / 2,
				);
			}).catch((err) => {
				warn(`Failed to orbit camera around ${player.Name}: ${err}`);
				return Promise.delay(countdown / 2);
			});
		};
		const promise = orbitCameraAroundPlayer(otherPlayer).andThen(() => orbitCameraAroundPlayer(localPlayer));
		return () => promise.cancel();
	}, [cameraController]);

	return (
		<screengui>
			<textlabel
				AnchorPoint={new Vector2(0.5, 0)}
				Position={UDim2.fromScale(0.5, 0)}
				Text={`Match starting in ${timer}...`}
			/>
			<textlabel AnchorPoint={new Vector2(0.5, 1)} Position={UDim2.fromScale(0.5, 1)} Text={currentPlayer.Name} />
		</screengui>
	);
};

export default MatchStartScreen;
