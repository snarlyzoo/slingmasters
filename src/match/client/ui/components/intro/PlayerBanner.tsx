import React, { useEffect, useMemo, useState } from "@rbxts/react";
import { useMotion } from "@rbxts/react-ripple";
import { Players } from "@rbxts/services";
import { MatchBotInstance } from "match/shared/types";

interface PlayerBannerProps {
	AnchorPoint?: Vector2;
	Position?: UDim2;
	Size?: UDim2;
	player: Player | MatchBotInstance;
	animationDelay?: number;
}

const PlayerBanner = ({
	AnchorPoint,
	Position,
	Size,
	player,
	animationDelay = 0,
}: PlayerBannerProps): React.Element => {
	const teamColor3 = useMemo(() => player.TeamColor.Color, [player.TeamColor]);

	const [thumbnail, setThumbnail] = useState("");

	const [thumbnailScale, thumbnailMotion] = useMotion(0);
	const [nameScale, nameMotion] = useMotion(0);

	useEffect(() => {
		task.delay(animationDelay, () => {
			thumbnailMotion.spring(1, { tension: 180, friction: 12 });
			task.delay(0.2, () => nameMotion.spring(1, { tension: 180, friction: 12 }));
		});
	}, []);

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

	return (
		<frame
			AnchorPoint={AnchorPoint}
			BackgroundColor3={teamColor3.Lerp(new Color3(0, 0, 0), 0.5)}
			BorderSizePixel={0}
			Position={Position}
			Size={Size}
		>
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundColor3={teamColor3}
				BorderSizePixel={0}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={UDim2.fromScale(0.8, 1)}
			></frame>

			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={UDim2.fromScale(1, 0)}
			>
				<imagelabel
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor={new BrickColor("Dark stone grey")}
					BorderSizePixel={0}
					Position={UDim2.fromScale(0.5, 0.45)}
					Size={UDim2.fromScale(0, 0.5)}
					Image={thumbnail}
				>
					<uiaspectratioconstraint
						AspectType={Enum.AspectType.ScaleWithParentSize}
						DominantAxis={Enum.DominantAxis.Height}
					/>
					<uicorner CornerRadius={new UDim(0.1, 0)} />
					<uiscale Scale={thumbnailScale} />
					<uistroke
						Color={new BrickColor("Gold").Color}
						StrokeSizingMode={Enum.StrokeSizingMode.ScaledSize}
						Thickness={0.1}
					/>
				</imagelabel>

				<textlabel
					AnchorPoint={new Vector2(0.5, 1)}
					BackgroundColor={new BrickColor("Bright violet")}
					BorderSizePixel={0}
					Position={UDim2.fromScale(0.5, 1)}
					Size={UDim2.fromScale(1, 0.15)}
					Font={Enum.Font.DenkOne}
					Text={player.Name}
					TextColor3={new Color3(1, 1, 1)}
					TextScaled={true}
				>
					<uiscale Scale={nameScale} />
				</textlabel>

				<uiaspectratioconstraint AspectType={Enum.AspectType.ScaleWithParentSize} />
			</frame>
		</frame>
	);
};

export default PlayerBanner;
