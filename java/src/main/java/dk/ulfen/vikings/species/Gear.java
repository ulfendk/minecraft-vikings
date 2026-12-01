package dk.ulfen.vikings.species;

import org.jspecify.annotations.Nullable;

/**
 * One item of the mod, from data/vikings/items.json (src/items.mjs). `kind` is one of
 * basic, sword, shield, ship, flag, hat, drink, kit; `design` is a shield's painting.
 */
public record Gear(String id, String kind, int stack, @Nullable Sword sword, @Nullable Hat hat, @Nullable String design) {
	public record Sword(float damage, float speed, int durability, String tier, String repair, int enchant) {}

	public record Hat(int armor) {}
}
