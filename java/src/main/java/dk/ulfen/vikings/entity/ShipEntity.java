package dk.ulfen.vikings.entity;

import java.util.List;

import com.geckolib.animatable.GeoEntity;
import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.animation.AnimationController;
import com.geckolib.animation.RawAnimation;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.vikings.VikingRegistry;
import dk.ulfen.vikings.Vikings;
import dk.ulfen.vikings.Sea;
import dk.ulfen.vikings.species.ShipSpec;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.tags.DamageTypeTags;
import net.minecraft.tags.FluidTags;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityDimensions;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MoverType;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/**
 * A ship (færing, knarr, longship). The server sails it every tick with {@link Sea} (the
 * same model the Bedrock add-on runs) from the helmsman's keys: the first passenger is at
 * the steering oar. Sneak and hit it, with nobody aboard, to pick it up.
 */
public class ShipEntity extends Mob implements GeoEntity {
	private static final EntityDataAccessor<Boolean> SAILING = SynchedEntityData.defineId(ShipEntity.class, EntityDataSerializers.BOOLEAN);
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	public final ShipSpec spec;
	private Sea.State state;
	private @Nullable Player greeted;
	/** Tests sail a ship without a player aboard: { fwd, side }. */
	public int @Nullable [] testInput;

	public ShipEntity(EntityType<? extends ShipEntity> type, Level level) {
		super(type, level);
		this.spec = SpeciesRegistry.ship(BuiltInRegistries.ENTITY_TYPE.getKey(type).getPath());
		this.setPersistenceRequired();
		this.setNoGravity(true);
		this.state = Sea.State.initial(0);
	}

	public static AttributeSupplier.Builder createAttributes(ShipSpec s) {
		return Mob.createMobAttributes()
			.add(Attributes.MAX_HEALTH, s.health())
			.add(Attributes.MOVEMENT_SPEED, 0)
			.add(Attributes.KNOCKBACK_RESISTANCE, 1.0)
			.add(Attributes.CAMERA_DISTANCE, 4 + s.scale() * 3);
	}

	@Override
	protected void defineSynchedData(SynchedEntityData.Builder builder) {
		super.defineSynchedData(builder);
		builder.define(SAILING, false);
	}

	public boolean sailing() {
		return this.entityData.get(SAILING);
	}

	public Sea.State sea() {
		return this.state;
	}

	public void setSea(Sea.State s) {
		this.state = s;
	}

	public @Nullable Player helmsman() {
		return this.getFirstPassenger() instanceof Player p ? p : null;
	}

	// ------------------------------------------------------------ sailing

	@Override
	public void tick() {
		super.tick();
		this.yBodyRot = this.yHeadRot = this.getYRot();
		if (this.level() instanceof ServerLevel level) sail(level);
	}

	@Override
	public void travel(Vec3 input) {}

	private boolean water(double dy) {
		return this.level().getFluidState(BlockPos.containing(this.getX(), this.getY() + dy, this.getZ())).is(FluidTags.WATER);
	}

	/** Is there land under the bow (dir 1) or the stern (dir -1)? */
	public boolean landAt(int dir) {
		for (double[] p : Sea.hullPoints(this.getX(), this.getY(), this.getZ(), this.getYRot(), this.spec.reach(), dir)) {
			BlockPos pos = BlockPos.containing(p[0], p[1], p[2]);
			if (!this.level().getBlockState(pos).getCollisionShape(this.level(), pos).isEmpty()) return true;
		}
		return false;
	}

	public Sea.Env environment() {
		boolean inWater = water(0.05);
		boolean floating = water(-0.05) && !inWater;
		BlockState below = this.level().getBlockState(BlockPos.containing(this.getX(), this.getY() - 0.05, this.getZ()));
		boolean grounded = !below.isAir() && below.getFluidState().isEmpty();
		return new Sea.Env(floating, inWater, grounded, landAt(1), landAt(-1), Sea.wind(this.level().getGameTime()));
	}

	private void sail(ServerLevel level) {
		Player pilot = helmsman();
		int fwd = 0, side = 0;
		if (pilot instanceof ServerPlayer sp) {
			var in = sp.getLastClientInput();
			fwd = (in.forward() ? 1 : 0) - (in.backward() ? 1 : 0);
			side = (in.left() ? 1 : 0) - (in.right() ? 1 : 0);
		} else if (this.testInput != null) {
			fwd = this.testInput[0];
			side = this.testInput[1];
		}
		Sea.Env env = environment();
		// Moored with nobody aboard: leave it be.
		if (pilot == null && this.testInput == null && env.floating() && this.state.speed() == 0 && this.state.sail() == 0) return;
		Sea.Step r = Sea.step(this.state, fwd, side, this.spec.sea(), env);
		this.state = r.state();
		Vec3 v = new Vec3(r.vx(), r.vy(), r.vz());
		this.setDeltaMovement(v);
		this.move(MoverType.SELF, v);
		this.setYRot((float) r.state().yaw());
		this.yRotO = this.getYRot();
		this.resetFallDistance();
		boolean sailing = this.spec.sea().rowed() ? Math.abs(r.state().speed()) > 0.02 : r.state().sail() > 0.15;
		this.entityData.set(SAILING, sailing);
		if (pilot instanceof ServerPlayer sp && this.tickCount % 5 == 0) {
			if (this.greeted != sp) {
				this.greeted = sp;
				sp.sendSystemMessage(Component.translatable(Vikings.MOD_ID + (this.spec.sea().rowed() ? ".hud.oars" : ".hud.helm")));
			}
			hud(sp, env);
		}
		if (pilot == null) this.greeted = null;
	}

	private void hud(ServerPlayer p, Sea.Env env) {
		String ns = Vikings.MOD_ID;
		if (env.grounded() && !env.floating()) p.sendOverlayMessage(Component.translatable(ns + ".hud.beached"));
		else if (this.spec.sea().rowed()) p.sendOverlayMessage(Component.translatable(ns + ".hud.rowboat", Sea.kmh(this.state.speed())));
		else p.sendOverlayMessage(Component.translatable(ns + ".hud.ship", Math.round(this.state.sail() * 100) + "%", Sea.kmh(this.state.speed()),
			Component.translatable(ns + ".dir." + Sea.compass(env.wind().yaw()))));
	}

	// ------------------------------------------------------------ passengers

	@Override
	protected InteractionResult mobInteract(Player player, InteractionHand hand) {
		if (player.isSecondaryUseActive() || !canAddPassenger(player)) return InteractionResult.PASS;
		if (!this.level().isClientSide()) player.startRiding(this);
		return InteractionResult.SUCCESS;
	}

	@Override
	protected boolean canAddPassenger(Entity passenger) {
		return this.getPassengers().size() < this.spec.seats().size();
	}

	@Override
	public @Nullable LivingEntity getControllingPassenger() {
		return null;
	}

	/** A seat in world space, relative to the ship's position. */
	public Vec3 seat(int i) {
		List<Double> at = this.spec.seats().get(Math.min(Math.max(0, i), this.spec.seats().size() - 1));
		return new Vec3(at.get(0), at.get(1), at.get(2)).yRot(-this.getYRot() * Mth.DEG_TO_RAD);
	}

	@Override
	protected Vec3 getPassengerAttachmentPoint(Entity passenger, EntityDimensions dimensions, float scale) {
		return seat(this.getPassengers().indexOf(passenger));
	}

	@Override
	protected void positionRider(Entity passenger, Entity.MoveFunction moveFunction) {
		super.positionRider(passenger, moveFunction);
		if (passenger instanceof LivingEntity living) living.setYBodyRot(this.getYRot());
	}

	@Override
	public Vec3 getDismountLocationForPassenger(LivingEntity passenger) {
		Vec3 side = new Vec3(this.getBbWidth() * 0.5 + 0.7, 0, 0).yRot(-this.getYRot() * Mth.DEG_TO_RAD);
		Vec3 rel = passenger.position().subtract(this.position());
		Vec3 pos = this.position().add(rel.dot(side) >= 0 ? side : side.scale(-1));
		return new Vec3(pos.x, this.getY() + 0.5, pos.z);
	}

	// ------------------------------------------------------------ a thing, not a mob

	/** Only players' blows and explosions hurt it; sneak and hit it to pick it up. */
	@Override
	public boolean hurtServer(ServerLevel level, DamageSource source, float amount) {
		if (source.is(DamageTypeTags.BYPASSES_INVULNERABILITY)) return super.hurtServer(level, source, amount);
		if (source.getDirectEntity() instanceof Player player) {
			if (player.isShiftKeyDown() && !this.isVehicle()) {
				if (!player.hasInfiniteMaterials()) this.spawnAtLocation(level, new ItemStack(VikingRegistry.item(this.spec.id())));
				this.discard();
				return false;
			}
			return super.hurtServer(level, source, amount);
		}
		if (source.is(DamageTypeTags.IS_EXPLOSION)) return super.hurtServer(level, source, amount);
		return false;
	}

	@Override
	public boolean causeFallDamage(double fallDistance, float damageModifier, DamageSource source) {
		return false;
	}

	@Override
	protected void tickDeath() {
		if (!this.level().isClientSide() && !this.isRemoved()) {
			this.ejectPassengers();
			this.level().broadcastEntityEvent(this, (byte) 60);
			this.remove(Entity.RemovalReason.KILLED);
		}
	}

	@Override
	protected SoundEvent getHurtSound(DamageSource source) {
		return SoundEvents.WOOD_HIT;
	}

	@Override
	protected SoundEvent getDeathSound() {
		return SoundEvents.WOOD_BREAK;
	}

	@Override
	public boolean canBreatheUnderwater() {
		return true;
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
	protected void addAdditionalSaveData(ValueOutput out) {
		super.addAdditionalSaveData(out);
		out.putDouble("Sail", this.state.sail());
		out.putDouble("Speed", this.state.speed());
	}

	@Override
	protected void readAdditionalSaveData(ValueInput in) {
		super.readAdditionalSaveData(in);
		this.state = new Sea.State(this.getYRot(), in.getDoubleOr("Speed", 0), in.getDoubleOr("Sail", 0), 0);
	}

	// ------------------------------------------------------------ GeckoLib

	@Override
	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		String base = "animation." + Vikings.MOD_ID + "." + this.spec.id() + ".";
		controllers.add(new AnimationController<>("bob", 0, state -> state.setAndContinue(RawAnimation.begin().thenLoop(base + "bob"))));
		controllers.add(new AnimationController<>("sails", 6, state -> state.setAndContinue(RawAnimation.begin().thenLoop(base + (sailing() ? "sail" : "furled")))));
	}

	@Override
	public AnimatableInstanceCache getAnimatableInstanceCache() {
		return this.geoCache;
	}
}
