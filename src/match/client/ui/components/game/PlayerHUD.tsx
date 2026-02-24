import React, { useEffect, useMemo, useState } from "@rbxts/react";
import { useMotion } from "@rbxts/react-ripple";
import { Players } from "@rbxts/services";
import { MatchBotInstance } from "match/shared/types";

export enum PlayerHUDDirection {
	Left,
	Right,
}

interface PlayerHUDProps {
	AnchorPoint?: Vector2;
	Position?: UDim2;
	Size?: UDim2;
	player: Player | MatchBotInstance;
	direction?: PlayerHUDDirection;
}

const getHealthColor = (percent: number): Color3 => {
	const green = Color3.fromRGB(80, 200, 100);
	const yellow = Color3.fromRGB(220, 190, 50);
	const red = Color3.fromRGB(210, 60, 60);
	if (percent > 0.66) {
		return green;
	} else if (percent > 0.33) {
		return green.Lerp(yellow, 1 - (percent - 0.33) / 0.33);
	} else {
		return yellow.Lerp(red, 1 - percent / 0.33);
	}
};

const PlayerHUD = ({
	AnchorPoint,
	Position,
	Size,
	player,
	direction = PlayerHUDDirection.Left,
}: PlayerHUDProps): React.Element => {
	const x = useMemo(() => (direction === PlayerHUDDirection.Right ? 1 : 0), [direction]);

	const [thumbnail, setThumbnail] = useState("");

	const [healthColor, setHealthColor] = useState(getHealthColor(1));
	const [healthScale, healthMotion] = useMotion(1);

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
		const humanoid = player.Character?.FindFirstChildOfClass("Humanoid");
		if (!humanoid) return;

		const connection = humanoid.HealthChanged.Connect((health) => {
			const percent = health / humanoid.MaxHealth;
			setHealthColor(getHealthColor(percent));
			healthMotion.spring(percent, { tension: 180, friction: 12 });
		});
		return () => {
			connection.Disconnect();
		};
	});

	return (
		<frame AnchorPoint={AnchorPoint} BackgroundTransparency={1} Position={Position} Size={Size}>
			<textlabel
				AnchorPoint={new Vector2(1 - x, 1)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(1 - x, 0.375)}
				Size={UDim2.fromScale(0.8, 0.35)}
				Font={Enum.Font.DenkOne}
				Text={player.Name}
				TextColor3={new Color3(1, 1, 1)}
				TextScaled={true}
				TextXAlignment={
					direction === PlayerHUDDirection.Left ? Enum.TextXAlignment.Left : Enum.TextXAlignment.Right
				}
			>
				<uicorner CornerRadius={new UDim(0.5, 0)} />
			</textlabel>

			<canvasgroup
				AnchorPoint={new Vector2(1 - x, 0)}
				BackgroundColor3={new BrickColor("Bright violet").Color.Lerp(new Color3(0, 0, 0), 0.5)}
				Position={UDim2.fromScale(1 - x, 0.375)}
				Size={UDim2.fromScale(0.925, 0.45)}
			>
				<frame
					AnchorPoint={new Vector2(x, 0.5)}
					BackgroundColor3={healthColor}
					BorderSizePixel={0}
					Position={UDim2.fromScale(x, 0.5)}
					Size={healthScale.map((scale) => UDim2.fromScale(scale, 1))}
				/>

				<uicorner CornerRadius={new UDim(0.5, 0)} />
			</canvasgroup>

			<imagelabel
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundColor={player.TeamColor}
				BorderSizePixel={0}
				Position={UDim2.fromScale(x, 0.5)}
				Size={UDim2.fromScale(0, 1)}
				Image={thumbnail}
			>
				<uiaspectratioconstraint
					AspectType={Enum.AspectType.ScaleWithParentSize}
					DominantAxis={Enum.DominantAxis.Height}
				/>
				<uicorner CornerRadius={new UDim(0.5, 0)} />
			</imagelabel>
		</frame>
	);
};

export default PlayerHUD;
