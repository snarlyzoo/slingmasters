import React, { useEffect, useState } from "@rbxts/react";
import { HealthBar, HealthBarDirection, PlayerIcon } from "match/client/ui/components/game";
import { MatchBotInstance } from "match/shared/types";

interface GameScreenProps {
	leftPlayer: Player;
	rightPlayer: Player | MatchBotInstance;
}

const GameScreen = ({ leftPlayer, rightPlayer }: GameScreenProps): React.Element => {
	const [leftPlayerHealth, setLeftPlayerHealth] = useState(100);
	const [rightPlayerHealth, setRightPlayerHealth] = useState(100);

	useEffect(() => {
		const humanoid = leftPlayer.Character?.FindFirstChildOfClass("Humanoid");
		if (!humanoid) return;
		const connection = humanoid.HealthChanged.Connect(() => setLeftPlayerHealth(humanoid.Health));
		return () => connection.Disconnect();
	}, [leftPlayer]);

	useEffect(() => {
		const humanoid = rightPlayer.Character?.FindFirstChildOfClass("Humanoid");
		if (!humanoid) return;
		const connection = humanoid.HealthChanged.Connect(() => setRightPlayerHealth(humanoid.Health));
		return () => connection.Disconnect();
	}, [rightPlayer]);

	return (
		<screengui IgnoreGuiInset={true} ResetOnSpawn={false} ZIndexBehavior={Enum.ZIndexBehavior.Sibling}>
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0)}
				Size={UDim2.fromScale(0.5, 0.2)}
			>
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor={new BrickColor("Bright violet")}
					BorderSizePixel={0}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={UDim2.fromScale(0.8, 1)}
				>
					<textlabel
						AnchorPoint={new Vector2(0, 1)}
						BackgroundTransparency={1}
						Position={UDim2.fromScale(0.0375, 0.35)}
						Size={UDim2.fromScale(0.3875, 0.35)}
						Font={Enum.Font.DenkOne}
						Text={leftPlayer.Name}
						TextColor3={new Color3(1, 1, 1)}
						TextScaled={true}
						TextXAlignment={Enum.TextXAlignment.Left}
					/>
					<HealthBar
						AnchorPoint={new Vector2(0, 0)}
						Position={UDim2.fromScale(0, 0.35)}
						Size={UDim2.fromScale(0.425, 0.5)}
						health={leftPlayerHealth}
					/>

					<textlabel
						AnchorPoint={new Vector2(1, 1)}
						BackgroundTransparency={1}
						Position={UDim2.fromScale(0.9625, 0.35)}
						Size={UDim2.fromScale(0.3875, 0.35)}
						Font={Enum.Font.DenkOne}
						Text={rightPlayer.Name}
						TextColor3={new Color3(1, 1, 1)}
						TextScaled={true}
						TextXAlignment={Enum.TextXAlignment.Right}
					/>
					<HealthBar
						AnchorPoint={new Vector2(1, 0)}
						Position={UDim2.fromScale(1, 0.35)}
						Size={UDim2.fromScale(0.425, 0.5)}
						health={rightPlayerHealth}
						direction={HealthBarDirection.Right}
					/>

					<uipadding PaddingLeft={new UDim(0.02, 0)} PaddingRight={new UDim(0.02, 0)} />
				</frame>

				<PlayerIcon
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.1, 0.5)}
					Size={UDim2.fromScale(0.2, 1)}
					player={leftPlayer}
				/>

				<PlayerIcon
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.9, 0.5)}
					Size={UDim2.fromScale(0.2, 1)}
					player={rightPlayer}
				/>

				<uiaspectratioconstraint AspectRatio={12} />
			</frame>

			<uipadding PaddingTop={new UDim(0.025, 0)} />
		</screengui>
	);
};

export default GameScreen;
