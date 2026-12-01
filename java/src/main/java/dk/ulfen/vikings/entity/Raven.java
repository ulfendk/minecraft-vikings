package dk.ulfen.vikings.entity;

import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.vikings.Vikings;
import dk.ulfen.vikings.species.Species;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.AgeableMob;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.TamableAnimal;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.animal.Animal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/**
 * The Raven. Tame it with rotten flesh; then it follows you, sits when told to (use it
 * with an empty hand), croaks when something hostile comes near, and rides on your
 * shoulder (sneak and use it with an empty hand; sneak again to let it down).
 */
public class Raven extends TamableAnimal implements Being {
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	private @Nullable Species species;
	private @Nullable BeingLogic logic;
	private int perchedAt;
	private boolean ownerSneaking;
	private @Nullable Player perchedOn;

	public Raven(EntityType<? extends Raven> type, Level level) {
		super(type, level);
		this.setTame(false, false);
	}

	public boolean isTameItem(ItemStack stack) {
		Species.Tame t = species().tame();
		return t != null && t.items().contains(BuiltInRegistries.ITEM.getKey(stack.getItem()).toString());
	}

	@Override
	public boolean isFood(ItemStack stack) {
		return isTameItem(stack);
	}

	@Override
	public InteractionResult mobInteract(Player player, InteractionHand hand) {
		ItemStack held = player.getItemInHand(hand);
		if (!this.isTame() && isTameItem(held)) {
			held.consume(1, player);
			if (this.level() instanceof ServerLevel) {
				if (this.random.nextFloat() < species().tame().chance()) {
					this.tame(player);
					this.navigation.stop();
					this.setTarget(null);
					this.setOrderedToSit(true);
					this.level().broadcastEntityEvent(this, (byte) 7);
				} else {
					this.level().broadcastEntityEvent(this, (byte) 6);
				}
			}
			return InteractionResult.SUCCESS;
		}
		if (this.isTame() && this.isOwnedBy(player) && held.isEmpty()) {
			if (player.isShiftKeyDown()) {
				if (!this.level().isClientSide()) perch(player);
				return InteractionResult.SUCCESS;
			}
			this.setOrderedToSit(!this.isOrderedToSit());
			this.jumping = false;
			this.navigation.stop();
			return InteractionResult.SUCCESS;
		}
		return super.mobInteract(player, hand);
	}

	/**
	 * Up onto the player's shoulder. (Java won't let anything ride a player, so the raven
	 * keeps itself on the shoulder every tick; Bedrock rides the player's shoulder seat.)
	 */
	public boolean perch(Player player) {
		this.setOrderedToSit(false);
		this.perchedOn = player;
		this.perchedAt = this.tickCount;
		this.ownerSneaking = true;
		this.setNoGravity(true);
		if (player instanceof ServerPlayer sp) sp.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".perch"));
		return true;
	}

	public boolean isPerched() {
		return this.perchedOn != null;
	}

	public void unperch() {
		this.perchedOn = null;
		this.setNoGravity(false);
	}

	/** On the left shoulder, turning with the player. */
	public static Vec3 shoulder(Player p) {
		Vec3 side = new Vec3(0.38, 0, -0.05).yRot(-p.getYRot() * Mth.DEG_TO_RAD);
		return p.position().add(side.x, p.getBbHeight() * 0.74, side.z);
	}

	@Override
	public void tick() {
		super.tick();
		Player p = this.perchedOn;
		if (p == null || this.level().isClientSide()) return;
		if (!p.isAlive() || p.level() != this.level()) {
			unperch();
			return;
		}
		boolean sneaking = p.isShiftKeyDown();
		if (sneaking && !this.ownerSneaking && this.tickCount - this.perchedAt > 10) {
			unperch();
			return;
		}
		this.ownerSneaking = sneaking;
		Vec3 at = shoulder(p);
		this.setPos(at.x, at.y, at.z);
		this.setDeltaMovement(Vec3.ZERO);
		this.setYRot(p.getYRot());
		this.yBodyRot = p.getYRot();
		this.navigation.stop();
		this.resetFallDistance();
	}

	@Override
	public @Nullable AgeableMob getBreedOffspring(ServerLevel level, AgeableMob partner) {
		return null;
	}

	@Override
	public boolean canFallInLove() {
		return false;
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
		return BeingLogic.attributes(Animal.createAnimalAttributes(), s);
	}

	@Override
	protected void registerGoals() {
		logic().addGoals(this.goalSelector, this.targetSelector);
	}

	@Override
	public void aiStep() {
		super.aiStep();
		if (this.level() instanceof ServerLevel level) logic().tick(level);
	}

	@Override
	public boolean causeFallDamage(double fallDistance, float damageModifier, DamageSource source) {
		return false;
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
		this.playSound(BeingLogic.sound(species().sounds().step()), 0.3F, 1.0F);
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
