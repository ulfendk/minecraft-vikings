package dk.ulfen.vikings.species;

import java.util.List;

/** The shared numbers in data/vikings/rules.json: mead and Idun's apple, shields, raids, the kit, the serpent, the chariot, the banners and the places. */
public record Rules(Mead mead, Mead apple, Blocking blocking, Raid raid, Kit kit, Serpent serpent, Chariot chariot, List<Flag> flags, Places places) {
	public record Mead(List<Effect> effects, int hunger) {}

	public record Effect(String id, int seconds, int amplifier) {}

	/** Degrees either side of where you face that count as "the front"; a warrior's chance to block; durability. */
	public record Blocking(double arc, double mobChance, int durability, double wear) {}

	/** Checked every `every` seconds at night; 1 in `chance`; not again for `cooldown` minutes. */
	public record Raid(int every, int chance, int cooldown, int near, int far, List<String> crew) {}

	public record Kit(int ahead) {}

	/** The Midgard Serpent rises: every `every` seconds, over `depth` blocks of water, 1 in `chance`, `distance` off. */
	public record Serpent(int every, int chance, int cooldown, int depth, int distance) {}

	public record Chariot(double airSpeed, double ease, float width, float height, double health, List<List<Double>> seats) {}

	public record Flag(String id, float width, float height, double health) {}

	public record Folk(String id, List<Integer> at) {}

	public record Place(List<Folk> folk, List<Integer> chest, List<Integer> door, int skirt, List<Integer> size, int seedAhead) {}

	public record Places(Place longhouse, Place fortress, Place mound, Place yggdrasil) {}
}
