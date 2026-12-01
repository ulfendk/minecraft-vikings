package dk.ulfen.vikings.entity;

import java.util.List;

import com.geckolib.animatable.GeoEntity;
import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.animation.AnimationController;
import com.geckolib.animation.RawAnimation;
import com.geckolib.constant.DataTickets;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.vikings.VikingRegistry;
import dk.ulfen.vikings.Vikings;
import dk.ulfen.vikings.species.Rules;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LightningBolt;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MoverType;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/**
 * Thor's goat chariot: two seats, pulled by his two goats (part of its model). It flies (the
 * same rules as scripts/chariot.js on Bedrock, and Santa's sleigh in our Christmas mod):
 *  - ridden, walking forward: it flies where the driver looks, up and down too, and speeds up
 *    smoothly; walking backwards slows it, letting go makes it hover where it is
 *  - nobody in it: it falls (gently, no damage) and comes to rest on the ground
 * Only players can hurt it; sneak and hit it to pick it up again.
 */
public class Chariot extends Mob implements GeoEntity {
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);

	public Chariot(EntityType<? extends Chariot> type, Level level) {
		super(type, level);
		this.setPersistenceRequired();
	}

	private static Rules.Chariot spec() {
		return SpeciesRegistry.rules().chariot();
	}

	public static AttributeSupplier.Builder createAttributes() {
		return Mob.createMobAttributes()
			.add(Attributes.MAX_HEALTH, spec().health())
			.add(Attributes.MOVEMENT_SPEED, 0.45)
			.add(Attributes.STEP_HEIGHT, 1.0)
			.add(Attributes.KNOCKBACK_RESISTANCE, 1.0);
	}

	@Override
	protected InteractionResult mobInteract(Player player, InteractionHand hand) {
		if (player.isSecondaryUseActive() || this.getPassengers().size() >= spec().seats().size()) return InteractionResult.PASS;
		if (!this.level().isClientSide()) {
			player.startRiding(this);
			if (this.getFirstPassenger() == player) player.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".chariot"));
		}
		return InteractionResult.SUCCESS;
	}

	@Override
	protected boolean canAddPassenger(Entity passenger) {
		return this.getPassengers().size() < spec().seats().size();
	}

	@Override
	protected Vec3 getPassengerAttachmentPoint(Entity passenger, net.minecraft.world.entity.EntityDimensions dimensions, float scale) {
		List<List<Double>> seats = spec().seats();
		List<Double> at = seats.get(Math.min(Math.max(0, this.getPassengers().indexOf(passenger)), seats.size() - 1));
		// Bedrock seats are given facing -z; Java's attachment points face +z.
		return new Vec3(at.get(0), at.get(1), -at.get(2)).yRot(-this.getYRot() * ((float) Math.PI / 180F));
	}

	@Override
	public @Nullable LivingEntity getControllingPassenger() {
		return this.getFirstPassenger() instanceof Player p ? p : null;
	}

	@Override
	protected void tickRidden(Player player, Vec3 input) {
		super.tickRidden(player, input);
		this.setRot(player.getYRot(), 0);
		this.yRotO = this.yBodyRot = this.yHeadRot = this.getYRot();
	}

	@Override
	protected Vec3 getRiddenInput(Player player, Vec3 input) {
		return new Vec3(0, 0, player.zza);
	}

	@Override
	protected float getRiddenSpeed(Player player) {
		return (float) spec().airSpeed();
	}

	/** Where the chariot wants to go: the driver's look, at full speed forward or slowly backwards. */
	public static Vec3 target(Vec3 look, float forward, boolean grounded) {
		double f = forward > 0.3 ? 1 : forward < -0.3 ? -0.35 : 0;
		if (f == 0) return Vec3.ZERO;
		double speed = spec().airSpeed() * f;
		double y = grounded && look.y < 0 ? 0 : look.y * speed;
		return new Vec3(look.x * speed, y, look.z * speed);
	}

	@Override
	public void travel(Vec3 input) {
		if (this.getControllingPassenger() instanceof Player driver) {
			// No gravity while someone drives (the server then doesn't take it for a cheat).
			this.setNoGravity(true);
			Vec3 t = target(driver.getViewVector(1.0F), (float) input.z, this.onGround());
			Vec3 v = this.getDeltaMovement();
			v = v.add(t.subtract(v).scale(spec().ease()));
			this.setDeltaMovement(v);
			this.move(MoverType.SELF, v);
			if (this.onGround() && v.y < 0) this.setDeltaMovement(v.multiply(1, 0, 1));
			return;
		}
		this.setNoGravity(false);
		Vec3 v = this.getDeltaMovement();
		this.setDeltaMovement(v.x * 0.8, Math.max(v.y - 0.06, -0.7), v.z * 0.8);
		this.move(MoverType.SELF, this.getDeltaMovement());
		if (this.onGround()) this.setDeltaMovement(this.getDeltaMovement().multiply(0.5, 0, 0.5));
	}

	@Override
	public void tick() {
		super.tick();
		if (!this.isVehicle() || this.getDeltaMovement().length() < 0.2 || this.onGround()) return;
		if (this.level().isClientSide()) {
			this.level().addParticle(ParticleTypes.ELECTRIC_SPARK, getX() + (this.random.nextDouble() - 0.5) * 1.2, getY() + 0.2, getZ() + (this.random.nextDouble() - 0.5) * 1.2, 0, -0.02, 0);
		}
	}

	@Override
	public boolean causeFallDamage(double fallDistance, float damageModifier, DamageSource source) {
		return false;
	}

	@Override
	public void thunderHit(ServerLevel level, LightningBolt bolt) {}

	@Override
	public boolean hurtServer(ServerLevel level, DamageSource source, float damage) {
		if (!(source.getEntity() instanceof Player player)) return false;
		if (player.isShiftKeyDown() || player.isCreative()) {
			if (!this.isVehicle()) {
				if (!player.isCreative()) this.spawnAtLocation(level, new ItemStack(VikingRegistry.item("goat_chariot")));
				this.discard();
			}
			return false;
		}
		return super.hurtServer(level, source, damage);
	}

	@Override
	public boolean isPushable() {
		return false;
	}

	@Override
	public boolean removeWhenFarAway(double distance) {
		return false;
	}

	@Override
	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		controllers.add(new AnimationController<>("ride", 4, state -> {
			Vec3 v = state.getDataOrDefault(DataTickets.VELOCITY, Vec3.ZERO);
			String anim = v.length() * 20 > 1 ? "move" : "idle";
			return state.setAndContinue(RawAnimation.begin().thenLoop("animation." + Vikings.MOD_ID + ".goat_chariot." + anim));
		}));
	}

	@Override
	public AnimatableInstanceCache getAnimatableInstanceCache() {
		return this.geoCache;
	}
}
