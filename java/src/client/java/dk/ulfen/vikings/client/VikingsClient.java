package dk.ulfen.vikings.client;

import dk.ulfen.vikings.VikingRegistry;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.EntityRenderers;
import net.minecraft.world.entity.EntityType;

public class VikingsClient implements ClientModInitializer {
	@Override
	public void onInitializeClient() {
		VikingRegistry.TYPES.forEach((id, type) -> geo(type, id, SpeciesRegistry.get(id).glow(), 1, 0.4F));
		VikingRegistry.SHIPS.forEach((id, type) -> geo(type, id, false, SpeciesRegistry.ship(id).scale(), SpeciesRegistry.ship(id).width() * 0.5F));
		VikingRegistry.FLAGS.forEach((id, type) -> geo(type, id, false, 1, 0.2F));
		geo(VikingRegistry.CHARIOT, "goat_chariot", false, 1, 0.8F);
	}

	@SuppressWarnings({ "unchecked", "rawtypes" })
	private static void geo(EntityType<?> type, String id, boolean glow, float scale, float shadow) {
		EntityRenderers.register((EntityType) type, (EntityRendererProvider) ctx -> new BeingRenderer(ctx, id, glow, scale, shadow));
	}
}
