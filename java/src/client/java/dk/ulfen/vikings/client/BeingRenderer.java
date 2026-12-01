package dk.ulfen.vikings.client;

import com.geckolib.animatable.GeoEntity;
import com.geckolib.model.DefaultedEntityGeoModel;
import com.geckolib.renderer.GeoEntityRenderer;
import com.geckolib.renderer.layer.builtin.AutoGlowingGeoLayer;

import dk.ulfen.vikings.VikingRegistry;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import net.minecraft.world.entity.Mob;

/**
 * Draws a being or a thing from its GeckoLib files: geckolib/models/entity/<id>.geo.json,
 * textures/entity/<id>.png and geckolib/animations/entity/<id>.animation.json, all generated
 * by tools/java.mjs, `scale` times its model's size (ships are drawn big).
 */
public class BeingRenderer<T extends Mob & GeoEntity> extends GeoEntityRenderer<T, LivingEntityRenderState> {
	public BeingRenderer(EntityRendererProvider.Context context, String id, boolean glow, float scale, float shadow) {
		super(context, new DefaultedEntityGeoModel<>(VikingRegistry.id(id)));
		this.shadowRadius = shadow;
		if (scale != 1) this.withScale(scale);
		if (glow) withRenderLayer(AutoGlowingGeoLayer::new);
	}
}
