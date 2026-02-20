import React from "@rbxts/react";

const LoadingScreen = (): React.Element => {
	return (
		<screengui IgnoreGuiInset={true} ResetOnSpawn={false}>
			<textlabel
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundTransparency={0.5}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={UDim2.fromScale(1, 1)}
				Text="Loading..."
			/>
		</screengui>
	);
};

export default LoadingScreen;
