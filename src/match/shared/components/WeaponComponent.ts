import { BaseComponent, Component } from "@flamework/components";
import { DEFAULT_PROJECTILE_MODIFIER } from "match/shared/constants";
import { WeaponComponentAttributes, WeaponComponentInstance } from "match/shared/types";

@Component({
	tag: "Weapon",
	defaults: {
		ProjectileSpeed: DEFAULT_PROJECTILE_MODIFIER.speed,
		ProjectileAcceleration: DEFAULT_PROJECTILE_MODIFIER.acceleration,
		ProjectileRadius: DEFAULT_PROJECTILE_MODIFIER.radius,
		ProjectileLifetime: DEFAULT_PROJECTILE_MODIFIER.lifetime,
	},
})
class WeaponComponent extends BaseComponent<WeaponComponentAttributes, WeaponComponentInstance> {}

export default WeaponComponent;
