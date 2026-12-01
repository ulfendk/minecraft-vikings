package dk.ulfen.vikings.species;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * One being's stats, weapon, power and spawn rules, generated from src/creatures/*.mjs into
 * data/vikings/species.json by tools/java.mjs (the same numbers as the Bedrock add-on).
 */
public record Species(
	String id,
	String kind,
	double health,
	int xp,
	float width,
	float height,
	double speed,
	double attack,
	double knockbackResistance,
	double followRange,
	@Nullable Weapon weapon,
	String power,
	@Nullable Rally rally,
	@Nullable Lookout lookout,
	@Nullable Rage rage,
	@Nullable Chill chill,
	@Nullable Chill burn,
	@Nullable Thunder thunder,
	@Nullable String shield,
	List<String> hunts,
	boolean god,
	boolean jotunn,
	boolean boss,
	boolean water,
	String wild,
	@Nullable Bind bind,
	@Nullable Gift gift,
	@Nullable Tame tame,
	boolean shoulder,
	Traits traits,
	Sounds sounds,
	List<Spawn> spawn,
	List<String> egg,
	List<String> animations,
	boolean glow
) {
	public boolean hostile() {
		return kind.equals("hostile");
	}

	public boolean hasAnimation(String name) {
		return animations.contains(name);
	}

	/** A friendly Viking (or god) with a weapon: the warriors, the shieldmaidens, the Jarl, Odin and Thor. */
	public boolean folk() {
		return !hostile() && !wildHostile() && attack > 0;
	}

	/** Hostile until tamed (bound): Fenrir. */
	public boolean wildHostile() {
		return "hostile".equals(wild);
	}

	/** Melee only, for now. */
	public record Weapon(String type, List<Float> interval, float range, int burst, float spread, float damage) {}

	public record Rally(double radius, int seconds, int cooldown) {}

	public record Lookout(double radius, int cooldown) {}

	public record Rage(int seconds, int cooldown) {}

	public record Thunder(int cooldown) {}

	/** Gleipnir holds Fenrir only below this share of his health. */
	public record Bind(double below) {}

	/** An offering: what the god wants (null: nothing), what it gives, and how often (seconds). */
	public record Gift(@Nullable String wants, int cooldown, List<Given> gives) {}

	public record Given(String item, int min, int max, int weight) {}

	public record Chill(int seconds) {}

	public record Tame(List<String> items, float chance) {}

	public record Traits(boolean noFall, boolean undead, boolean burnsInDaylight, boolean fireproof) {}

	public record Sounds(String ambient, String hurt, String death, String step, float pitchMin, float pitchMax, int interval) {}

	public record Spawn(List<String> biomes, String placement, int weight, int min, int max) {}
}
