package dk.ulfen.vikings.entity;

import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.vikings.species.Species;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import org.jspecify.annotations.Nullable;

/** The hostile ones: the Raiders, the Berserker, the Draugr and the jætter. */
public class HostileViking extends Monster implements Being {
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	private @Nullable Species species;
	private @Nullable BeingLogic logic;

	public HostileViking(EntityType<? extends HostileViking> type, Level level) {
		super(type, level);
	}

	@Override
	public Species species() {
		if (this.species == null) this.species = SpeciesRegistry.of(this.getType());
		return this.species;
	}

	@Override
	public BeingLogic logic() {
		if (this.logic == null) this.logic = new BeingLogic(this);
		return this.logic;
	}

	public static AttributeSupplier.Builder createAttributes(Species s) {
		return BeingLogic.attributes(Monster.createMonsterAttributes(), s);
	}

	@Override
	protected void registerGoals() {
		logic().addGoals(this.goalSelector, this.targetSelector);
	}

	@Override
	public boolean doHurtTarget(ServerLevel level, Entity target) {
		playAction("attack");
		boolean hit = super.doHurtTarget(level, target);
		if (hit) logic().afterHit(target);
		return hit;
	}

	@Override
	public boolean hurtServer(ServerLevel level, DamageSource source, float damage) {
		if (logic().tryBlock(level, source)) return false;
		boolean hurt = super.hurtServer(level, source, damage);
		if (hurt) logic().onHurt(level);
		return hurt;
	}

	@Override
	public void startSeenByPlayer(net.minecraft.server.level.ServerPlayer player) {
		super.startSeenByPlayer(player);
		logic().seenBy(player, true);
	}

	@Override
	public void stopSeenByPlayer(net.minecraft.server.level.ServerPlayer player) {
		super.stopSeenByPlayer(player);
		logic().seenBy(player, false);
	}

	@Override
	public void aiStep() {
		super.aiStep();
		if (this.level() instanceof ServerLevel level) logic().tick(level);
	}

	@Override
	public boolean canBreatheUnderwater() {
		return species().traits().undead();
	}

	@Override
	protected int getBaseExperienceReward(ServerLevel level) {
		return species().xp();
	}

	@Override
	protected @Nullable SoundEvent getAmbientSound() {
		return BeingLogic.sound(species().sounds().ambient());
	}

	@Override
	protected SoundEvent getHurtSound(DamageSource source) {
		return BeingLogic.sound(species().sounds().hurt());
	}

	@Override
	protected SoundEvent getDeathSound() {
		return BeingLogic.sound(species().sounds().death());
	}

	@Override
	protected void playStepSound(BlockPos pos, BlockState state) {
		this.playSound(BeingLogic.sound(species().sounds().step()), 0.5F, 1.0F);
	}

	@Override
	public int getAmbientSoundInterval() {
		return species().sounds().interval() * 20;
	}

	@Override
	public float getVoicePitch() {
		return logic().voicePitch();
	}

	@Override
	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		logic().registerControllers(controllers);
	}

	@Override
	public AnimatableInstanceCache getAnimatableInstanceCache() {
		return this.geoCache;
	}
}
