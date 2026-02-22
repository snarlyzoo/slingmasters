import React, { useEffect, useMemo, useState } from "@rbxts/react";
import { useMotion } from "@rbxts/react-ripple";

export enum HealthBarDirection {
	Left,
	Right,
}

interface HealthBarProps {
	AnchorPoint?: Vector2;
	Position?: UDim2;
	Size?: UDim2;
	health: number;
	maxHealth?: number;
	direction?: HealthBarDirection;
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

const HealthBar = ({
	AnchorPoint,
	Position,
	Size,
	health,
	maxHealth = 100,
	direction = HealthBarDirection.Left,
}: HealthBarProps): React.Element => {
	const x = useMemo(() => (direction === HealthBarDirection.Right ? 1 : 0), [direction]);

	const [healthColor, setHealthColor] = useState(getHealthColor(1));
	const [healthScale, healthMotion] = useMotion(1);
	useEffect(() => {
		setHealthColor(getHealthColor(health / maxHealth));
		healthMotion.spring(health / maxHealth, { tension: 180, friction: 12 });
	}, [health]);

	return (
		<canvasgroup AnchorPoint={AnchorPoint} BackgroundTransparency={1} Position={Position} Size={Size}>
			<frame
				BackgroundColor3={new BrickColor("Bright violet").Color.Lerp(new Color3(0, 0, 0), 0.5)}
				Size={UDim2.fromScale(1, 1)}
			>
				<frame
					AnchorPoint={new Vector2(x, 0.5)}
					BackgroundColor3={healthColor}
					BorderSizePixel={0}
					Position={UDim2.fromScale(x, 0.5)}
					Size={healthScale.map((scale) => UDim2.fromScale(scale, 1))}
				/>
			</frame>

			<uicorner CornerRadius={new UDim(0.5, 0)} />
		</canvasgroup>
	);
};

export default HealthBar;
