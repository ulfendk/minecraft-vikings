package dk.ulfen.vikings.species;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.entity.EntityType;

/** Loads data/vikings/species.json, items.json, ships.json, blocks.json and rules.json from the mod jar at startup. */
public final class SpeciesRegistry {
	private static final Map<String, Species> BY_ID = new LinkedHashMap<>();
	private static final Map<String, Gear> GEAR = new LinkedHashMap<>();
	private static final Map<String, ShipSpec> SHIPS = new LinkedHashMap<>();
	private static final Map<String, BlockSpec> BLOCKS = new LinkedHashMap<>();
	private static Rules rules;

	private SpeciesRegistry() {}

	public static void load() {
		if (!BY_ID.isEmpty()) return;
		for (Species s : read("species.json", new TypeToken<List<Species>>() {})) BY_ID.put(s.id(), s);
		for (Gear g : read("items.json", new TypeToken<List<Gear>>() {})) GEAR.put(g.id(), g);
		for (ShipSpec s : read("ships.json", new TypeToken<List<ShipSpec>>() {})) SHIPS.put(s.id(), s);
		for (BlockSpec b : read("blocks.json", new TypeToken<List<BlockSpec>>() {})) BLOCKS.put(b.id(), b);
		rules = read("rules.json", new TypeToken<Rules>() {});
	}

	public static <T> T read(String file, TypeToken<T> type) {
		try (InputStream in = SpeciesRegistry.class.getResourceAsStream("/data/vikings/" + file)) {
			if (in == null) throw new IllegalStateException(file + " missing from the mod jar (run `npm run build`)");
			return new Gson().fromJson(new InputStreamReader(in, StandardCharsets.UTF_8), type.getType());
		} catch (IOException e) {
			throw new IllegalStateException("Could not read " + file, e);
		}
	}

	public static Iterable<Species> all() {
		load();
		return BY_ID.values();
	}

	public static Iterable<Gear> gear() {
		load();
		return GEAR.values();
	}

	public static Gear gear(String id) {
		load();
		Gear g = GEAR.get(id);
		if (g == null) throw new IllegalArgumentException("Unknown item " + id);
		return g;
	}

	public static Iterable<ShipSpec> ships() {
		load();
		return SHIPS.values();
	}

	public static ShipSpec ship(String id) {
		load();
		ShipSpec s = SHIPS.get(id);
		if (s == null) throw new IllegalArgumentException("Unknown ship " + id);
		return s;
	}

	public static Iterable<BlockSpec> blocks() {
		load();
		return BLOCKS.values();
	}

	public static Rules rules() {
		load();
		return rules;
	}

	public static Species get(String id) {
		load();
		Species s = BY_ID.get(id);
		if (s == null) throw new IllegalArgumentException("Unknown being " + id);
		return s;
	}

	/** Species of one of our entity types (its registry path is the species id). */
	public static Species of(EntityType<?> type) {
		return get(BuiltInRegistries.ENTITY_TYPE.getKey(type).getPath());
	}
}
