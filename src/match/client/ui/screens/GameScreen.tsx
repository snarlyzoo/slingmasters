import React from "@rbxts/react";
import { PlayerHUD, PlayerHUDDirection } from "match/client/ui/components/game";
import { MatchBotInstance } from "match/shared/types";

interface GameScreenProps {
	leftPlayer: Player;
	rightPlayer: Player | MatchBotInstance;
}

const GameScreen = ({ leftPlayer, rightPlayer }: GameScreenProps): React.Element => {
	return (
		<screengui IgnoreGuiInset={true} ResetOnSpawn={false} ZIndexBehavior={Enum.ZIndexBehavior.Sibling}>
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundColor={new BrickColor("Bright violet")}
				BorderSizePixel={0}
				Position={UDim2.fromScale(0.5, 0)}
				Size={UDim2.fromScale(0.5, 0.2)}
			>
				<PlayerHUD
					AnchorPoint={new Vector2(0, 0.5)}
					Position={UDim2.fromScale(0, 0.5)}
					Size={UDim2.fromScale(0.425, 1)}
					player={leftPlayer}
				/>
				<PlayerHUD
					AnchorPoint={new Vector2(1, 0.5)}
					Position={UDim2.fromScale(1, 0.5)}
					Size={UDim2.fromScale(0.425, 1)}
					player={rightPlayer}
					direction={PlayerHUDDirection.Right}
				/>

				<uiaspectratioconstraint AspectRatio={8} />
			</frame>

			<uipadding PaddingTop={new UDim(0.025, 0)} />
		</screengui>
	);
};

export default GameScreen;
