package dk.ulfen.vikings.entity;

import com.geckolib.animatable.GeoEntity;
import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.animation.AnimationController;
import com.geckolib.animation.RawAnimation;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.vikings.Vikings;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.level.Level;

/** A flag on a pole, flapping in the wind. Only players' blows break it, and then it drops itself. */
public class FlagEntity extends Mob implements GeoEntity {
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);

	public FlagEntity(EntityType<? extends FlagEntity> type, Level level) {
		super(type, level);
	}

	public static AttributeSupplier.Builder createAttributes(double health) {
		return Mob.createMobAttributes().add(Attributes.MAX_HEALTH, health).add(Attributes.MOVEMENT_SPEED, 0).add(Attributes.KNOCKBACK_RESISTANCE, 1);
	}

	@Override
	public boolean hurtServer(ServerLevel level, DamageSource source, float amount) {
		return Standing.hurt(this, level, source, amount) && super.hurtServer(level, source, Standing.amount(this, source, amount));
	}

	@Override
	protected void tickDeath() {
		Standing.tickDeath(this);
	}

	@Override
	protected SoundEvent getHurtSound(DamageSource source) {
		return SoundEvents.WOOL_HIT;
	}

	@Override
	protected SoundEvent getDeathSound() {
		return SoundEvents.WOOD_BREAK;
	}

	@Override
	public boolean isPushable() {
		return false;
	}

	@Override
	protected void doPush(Entity entity) {}

	@Override
	public boolean isPushedByFluid() {
		return false;
	}

	@Override
	public boolean canBeLeashed() {
		return false;
	}

	@Override
	public boolean removeWhenFarAway(double distance) {
		return false;
	}

	@Override
	public boolean requiresCustomPersistence() {
		return true;
	}

	@Override
	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		String id = BuiltInRegistries.ENTITY_TYPE.getKey(this.getType()).getPath();
		controllers.add(new AnimationController<>("wave", 0, state -> state.setAndContinue(RawAnimation.begin().thenLoop("animation." + Vikings.MOD_ID + "." + id + ".wave"))));
	}

	@Override
	public AnimatableInstanceCache getAnimatableInstanceCache() {
		return this.geoCache;
	}
}
