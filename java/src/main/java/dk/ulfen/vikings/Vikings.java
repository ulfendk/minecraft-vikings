package dk.ulfen.vikings;

import dk.ulfen.vikings.species.SpeciesRegistry;
import net.fabricmc.api.ModInitializer;

public class Vikings implements ModInitializer {
	public static final String MOD_ID = "vikings";

	@Override
	public void onInitialize() {
		SpeciesRegistry.load();
		VikingRegistry.register();
		Raids.register();
		SerpentRising.register();
	}
}
