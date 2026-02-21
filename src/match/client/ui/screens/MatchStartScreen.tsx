import React, { useEffect, useMemo } from "@rbxts/react";
import { useMotion } from "@rbxts/react-ripple";
import { Players } from "@rbxts/services";
import PlayerBanner from "match/client/ui/components/PlayerBanner";
import { MatchBotInstance } from "match/shared/types";

interface MatchStartScreenProps {
	player1: Player;
	player2: Player | MatchBotInstance;
}

const MatchStartScreen = ({ player1, player2 }: MatchStartScreenProps): React.Element => {
	const [localPlayer, otherPlayer] = useMemo(
		() => (player1 === Players.LocalPlayer ? [player1, player2] : [player2, player1]),
		[player1, player2],
	);

	const [versusScale, versusMotion] = useMotion(0);

	useEffect(() => {
		task.delay(1, () => versusMotion.spring(1, { tension: 180, friction: 12 }));
	}, []);

	return (
		<screengui IgnoreGuiInset={true} ResetOnSpawn={false}>
			<frame BackgroundColor3={new Color3(0, 0, 0)} Size={UDim2.fromScale(1, 1)}>
				<PlayerBanner
					AnchorPoint={new Vector2(1, 0.5)}
					Position={UDim2.fromScale(0.4, 0.5)}
					Size={UDim2.fromScale(0.35, 1)}
					player={localPlayer}
					animationDelay={1.5}
				/>
				<PlayerBanner
					AnchorPoint={new Vector2(0, 0.5)}
					Position={UDim2.fromScale(0.6, 0.5)}
					Size={UDim2.fromScale(0.35, 1)}
					player={otherPlayer}
					animationDelay={1.6}
				/>

				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundTransparency={1}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={UDim2.fromScale(0.2, 0)}
				>
					<frame
						AnchorPoint={new Vector2(0.5, 0.5)}
						BackgroundTransparency={1}
						Position={UDim2.fromScale(0.5, 0.5)}
						Rotation={45}
						Size={UDim2.fromScale(0.5, 0.5)}
					>
						<uistroke
							Color={new Color3(1, 1, 1)}
							LineJoinMode={Enum.LineJoinMode.Miter}
							StrokeSizingMode={Enum.StrokeSizingMode.ScaledSize}
							Thickness={0.05}
						/>
					</frame>
					<textlabel
						AnchorPoint={new Vector2(0.5, 0.5)}
						BackgroundTransparency={1}
						Position={UDim2.fromScale(0.5, 0.5)}
						Size={UDim2.fromScale(0.33, 0.33)}
						Text={"VS"}
						TextColor3={new Color3(1, 1, 1)}
						TextScaled={true}
					/>

					<uiaspectratioconstraint AspectType={Enum.AspectType.ScaleWithParentSize} />
					<uiscale Scale={versusScale} />
				</frame>
			</frame>
		</screengui>
	);
};

export default MatchStartScreen;
