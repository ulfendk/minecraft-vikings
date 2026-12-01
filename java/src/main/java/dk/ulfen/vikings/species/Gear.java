package dk.ulfen.vikings.species;

import org.jspecify.annotations.Nullable;

/**
 * One item of the mod, from data/vikings/items.json (src/items.mjs). `kind` is one of
 * basic, sword, hammer, shield, ship, flag, hat, drink, apple, chariot, kit, tree; `design` is
 * a shield's painting, `thunder` Mjölnir's lightning.
 */
public record Gear(String id, String kind, int stack, @Nullable Sword sword, @Nullable Hat hat, @Nullable String design, @Nullable Thunder thunder) {
	public record Thunder(int range, int cooldown) {}

	public record Sword(float damage, float speed, int durability, String tier, String repair, int enchant) {}

	public record Hat(int armor) {}
}
