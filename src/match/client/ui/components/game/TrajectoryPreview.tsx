import React, { Fragment, useMemo } from "@rbxts/react";
import { useAtom } from "@rbxts/react-charm";
import { trajectoryPreviewAtom } from "match/client/atoms";

interface StatLabelProps {
	AnchorPoint?: Vector2;
	Position?: UDim2;
	Size?: UDim2;
	value: string;
	label: string;
}

const StatLabel = ({ AnchorPoint, Position, Size, value, label }: StatLabelProps): React.Element => {
	return (
		<frame AnchorPoint={AnchorPoint} BackgroundTransparency={1} Position={Position} Size={Size}>
			<textlabel
				AnchorPoint={new Vector2(0.5, 1)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0.75)}
				Size={UDim2.fromScale(1, 0.75)}
				Font={Enum.Font.DenkOne}
				Text={value}
				TextColor={new BrickColor("Bright violet")}
				TextScaled={true}
				TextYAlignment={Enum.TextYAlignment.Bottom}
			/>
			<textlabel
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0.75)}
				Size={UDim2.fromScale(1, 0.25)}
				Font={Enum.Font.DenkOne}
				Text={label}
				TextColor={new BrickColor("Bright violet")}
				TextScaled={true}
				TextYAlignment={Enum.TextYAlignment.Top}
			/>
		</frame>
	);
};

interface TrajectoryPreviewProps {
	Adornee: PVInstance;
}

const TrajectoryPreview = ({ Adornee }: TrajectoryPreviewProps): React.Element => {
	const trajectoryPreview = useAtom(trajectoryPreviewAtom);
	const [angle, power] = useMemo(() => {
		if (!trajectoryPreview) return [undefined, undefined];
		const { angle, power } = trajectoryPreview;
		return [angle, power];
	}, [trajectoryPreview]);

	if (angle === undefined || power === undefined) return <Fragment />;

	return (
		<Fragment>
			<billboardgui
				Adornee={Adornee}
				AlwaysOnTop={true}
				Size={UDim2.fromScale(12, 4)}
				StudsOffset={new Vector3(-3, 6, 0)}
			>
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor3={new Color3(1, 1, 1)}
					BorderSizePixel={0}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={UDim2.fromScale(1, 1)}
				>
					<StatLabel
						AnchorPoint={new Vector2(0.5, 0.5)}
						Size={UDim2.fromScale(0.5, 0.9)}
						value={`${math.round(power * 100)}%`}
						label="POWER"
					/>
					<StatLabel
						AnchorPoint={new Vector2(0.5, 0.5)}
						Size={UDim2.fromScale(0.5, 0.9)}
						value={`${math.round(math.deg(angle))}°`}
						label="ANGLE"
					/>

					<uicorner CornerRadius={new UDim(0.5, 0)} />
					<uilistlayout
						Padding={new UDim(0.1, 0)}
						FillDirection={Enum.FillDirection.Horizontal}
						HorizontalAlignment={Enum.HorizontalAlignment.Center}
						VerticalAlignment={Enum.VerticalAlignment.Center}
					/>
					<uipadding PaddingLeft={new UDim(0.1, 0)} PaddingRight={new UDim(0.1, 0)} />
				</frame>
			</billboardgui>
		</Fragment>
	);
};

export default TrajectoryPreview;
