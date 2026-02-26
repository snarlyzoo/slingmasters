export enum MatchStateType {
	WaitingForPlayers,
	Countdown,
	InProgress,
}

export type MatchBotInstance = {
	Name: string;
	readonly UserId: number;
	TeamColor: BrickColor;
	Character: Model | undefined;
};

export interface Projectile {
	origin: Vector3;
	forward: Vector3;
	angle: number;
	power: number;
	t: number;
	raycastParams: RaycastParams;
}
