import { useFlameworkDependency } from "@rbxts/flamework-react-utils";
import React, { useBinding, useEffect, useRef, useState } from "@rbxts/react";
import { Players, RunService } from "@rbxts/services";
import CameraController from "match/client/controllers/CameraController";
import { MatchBotInstance } from "match/shared/types";

interface OffScreenIndicatorProps {
	player: Player | MatchBotInstance;
}

const OffScreenIndicator = ({ player }: OffScreenIndicatorProps): React.Element | undefined => {
	const cameraController = useFlameworkDependency<CameraController>();

	const [thumbnail, setThumbnail] = useState("");

	const [visible, setVisible] = useState(false);

	const [positionBinding, setPositionBinding] = useBinding(UDim2.fromOffset(0, 0));
	const [distanceBinding, setDistanceBinding] = useBinding(0);
	const [rotationBinding, setRotationBinding] = useBinding(0);

	const visibleRef = useRef(visible);
	const distanceRef = useRef(0);

	const frameRef = useRef<Frame>();

	useEffect(() => {
		task.spawn(() => {
			const [content, isReady] = Players.GetUserThumbnailAsync(
				player.UserId,
				Enum.ThumbnailType.HeadShot,
				Enum.ThumbnailSize.Size420x420,
			);
			setThumbnail((prev) => (isReady ? content : prev));
		});
	}, [player.UserId]);

	useEffect(() => {
		const connection = RunService.Heartbeat.Connect(() => {
			if (!player.Character) return;

			const camera = cameraController.instance;

			const targetWorldPos = player.Character.GetPivot().Position;
			const [vector, onScreen] = camera.WorldToViewportPoint(targetWorldPos);

			const newVisible = !onScreen || vector.Z <= 0;
			if (newVisible !== visibleRef.current) {
				setVisible(newVisible);
				visibleRef.current = newVisible;
			}

			if (!newVisible || !frameRef.current) return;

			const sx = vector.Z <= 0 ? camera.ViewportSize.X - vector.X : vector.X;
			const sy = vector.Z <= 0 ? camera.ViewportSize.Y - vector.Y : vector.Y;
			const cx = camera.ViewportSize.X / 2;
			const cy = camera.ViewportSize.Y / 2;
			const dx = sx - cx;
			const dy = sy - cy;

			const edgePaddingX = frameRef.current.AbsoluteSize.X;
			const edgePaddingY = frameRef.current.AbsoluteSize.Y / 2;

			const scaleX = dx !== 0 ? (cx - edgePaddingX) / math.abs(dx) : math.huge;
			const scaleY = dy !== 0 ? (cy - edgePaddingY) / math.abs(dy) : math.huge;
			const s = math.min(scaleX, scaleY);

			setPositionBinding(UDim2.fromOffset(cx + dx * s, cy + dy * s));
			setRotationBinding(math.deg(math.atan2(dy, dx)));

			const newDistance = math.round(math.abs(targetWorldPos.X - camera.CFrame.X));
			if (newDistance !== distanceRef.current) {
				setDistanceBinding(newDistance);
				distanceRef.current = newDistance;
			}
		});
		return () => connection.Disconnect();
	}, [player, cameraController]);

	if (!visible) return undefined;

	return (
		<frame
			ref={frameRef}
			AnchorPoint={new Vector2(0.5, 0.5)}
			BackgroundTransparency={1}
			BorderSizePixel={0}
			Position={positionBinding}
			Size={UDim2.fromScale(0.1, 0.15)}
		>
			<imagelabel
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundColor={player.TeamColor}
				BorderSizePixel={0}
				Position={UDim2.fromScale(0.5, 0)}
				Size={UDim2.fromScale(0.9, 0.9)}
				Image={thumbnail}
			>
				<uicorner CornerRadius={new UDim(0.5, 0)} />
			</imagelabel>

			<textlabel
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundColor={new BrickColor("Bright violet")}
				Position={UDim2.fromScale(0.5, 0.75)}
				Size={UDim2.fromScale(0.75, 0.25)}
				Font={Enum.Font.DenkOne}
				Text={distanceBinding.map((distance) => `${distance}m`)}
				TextColor3={new Color3(1, 1, 1)}
				TextScaled={true}
			>
				<uicorner CornerRadius={new UDim(0.5, 0)} />
			</textlabel>

			<textlabel
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0.5)}
				Rotation={rotationBinding}
				Size={UDim2.fromScale(1.75, 0.75)}
				Font={Enum.Font.DenkOne}
				RichText={true}
				Text={">"}
				TextColor3={new Color3(1, 1, 1)}
				TextScaled={true}
				TextXAlignment={Enum.TextXAlignment.Right}
			>
				<uicorner CornerRadius={new UDim(0.5, 0)} />
				<uistroke
					Color={new BrickColor("Bright violet").Color}
					StrokeSizingMode={Enum.StrokeSizingMode.ScaledSize}
					Thickness={0.1}
				/>
			</textlabel>

			<uiaspectratioconstraint DominantAxis={Enum.DominantAxis.Height} />
		</frame>
	);
};

export default OffScreenIndicator;
