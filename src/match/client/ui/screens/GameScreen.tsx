import React, { Fragment, useMemo } from "@rbxts/react";
import { useAtom } from "@rbxts/react-charm";
import { Players } from "@rbxts/services";
import { activePlayerAtom } from "match/client/atoms";
import { OffScreenIndicator, PlayerHUD, PlayerHUDDirection, TrajectoryPreview } from "match/client/ui/components/game";
import { MatchBotInstance } from "match/shared/types";

interface GameScreenProps {
	leftPlayer: Player;
	rightPlayer: Player | MatchBotInstance;
}

const GameScreen = ({ leftPlayer, rightPlayer }: GameScreenProps): React.Element => {
	const activePlayer = useAtom(activePlayerAtom);

	const otherPlayer = useMemo(() => {
		return activePlayer === leftPlayer ? rightPlayer : leftPlayer;
	}, [activePlayer, leftPlayer, rightPlayer]);

	const localPlayerCharacter = useMemo(() => {
		const localPlayer = Players.LocalPlayer;
		if (localPlayer === leftPlayer || localPlayer === rightPlayer) return localPlayer.Character;
		return undefined;
	}, [leftPlayer, rightPlayer]);

	return (
		<Fragment>
			<screengui IgnoreGuiInset={true} ResetOnSpawn={false} ZIndexBehavior={Enum.ZIndexBehavior.Sibling}>
				<frame
					AnchorPoint={new Vector2(0.5, 0)}
					BackgroundColor={new BrickColor("Bright violet")}
					BorderSizePixel={0}
					Position={UDim2.fromScale(0.5, 0)}
					Size={UDim2.fromScale(0.4, 0.2)}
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

					<uiaspectratioconstraint AspectRatio={6} />
				</frame>

				<uipadding PaddingTop={new UDim(0.025, 0)} />

				<OffScreenIndicator player={otherPlayer} />
			</screengui>

			{localPlayerCharacter && <TrajectoryPreview Adornee={localPlayerCharacter} />}
		</Fragment>
	);
};

export default GameScreen;
