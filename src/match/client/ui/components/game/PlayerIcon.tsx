import React, { useEffect, useState } from "@rbxts/react";
import { Players } from "@rbxts/services";
import { MatchBotInstance } from "match/shared/types";

interface PlayerIconProps {
	AnchorPoint?: Vector2;
	Position?: UDim2;
	Size?: UDim2;
	player: Player | MatchBotInstance;
}

const PlayerIcon = ({ AnchorPoint, Position, Size, player }: PlayerIconProps): React.Element => {
	const [thumbnail, setThumbnail] = useState("");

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
		<imagelabel
			AnchorPoint={AnchorPoint}
			BackgroundColor={player.TeamColor}
			BorderSizePixel={0}
			Position={Position}
			Size={Size}
			Image={thumbnail}
		>
			<uiaspectratioconstraint />
			<uicorner CornerRadius={new UDim(0.5, 0)} />
		</imagelabel>
	);
};

export default PlayerIcon;
