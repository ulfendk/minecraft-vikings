package dk.ulfen.vikings.entity;

import java.util.List;

import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.animation.AnimationController;
import com.geckolib.animation.RawAnimation;
import com.geckolib.animation.object.PlayState;
import com.geckolib.constant.DataTickets;

import dk.ulfen.vikings.Vikings;
import dk.ulfen.vikings.species.Rules;
import dk.ulfen.vikings.species.Species;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.PathfinderMob;
import net.minecraft.world.entity.TamableAnimal;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.FloatGoal;
import net.minecraft.world.entity.ai.goal.FollowOwnerGoal;
import net.minecraft.world.entity.ai.goal.GoalSelector;
import net.minecraft.world.entity.ai.goal.LookAtPlayerGoal;
import net.minecraft.world.entity.ai.goal.MeleeAttackGoal;
import net.minecraft.world.entity.ai.goal.PanicGoal;
import net.minecraft.world.entity.ai.goal.RandomLookAroundGoal;
import net.minecraft.world.entity.ai.goal.SitWhenOrderedToGoal;
import net.minecraft.world.entity.ai.goal.WaterAvoidingRandomStrollGoal;
import net.minecraft.world.entity.ai.goal.target.HurtByTargetGoal;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.ai.goal.target.OwnerHurtByTargetGoal;
import net.minecraft.world.entity.ai.goal.target.OwnerHurtTargetGoal;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.monster.Creeper;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.npc.villager.AbstractVillager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.Vec3;

/**
 * What the beings share, whatever they extend (Monster or TamableAnimal): attributes, goals
 * by kind, the Jarl's rally, the Berserker's rage, the Draugr's chill, the Raven's lookout,
 * the warriors' shields and the GeckoLib controllers. One instance per entity holds its timers.
 */
public final class BeingLogic {
	private final PathfinderMob mob;
	private final Being being;
	private int powerCooldown = 40;
	private int rallyCooldown;

	public <T extends PathfinderMob & Being> BeingLogic(T mob) {
		this.mob = mob;
		this.being = mob;
	}

	private Species s() {
		return this.being.species();
	}

	public static AttributeSupplier.Builder attributes(AttributeSupplier.Builder b, Species s) {
		return b.add(Attributes.MAX_HEALTH, s.health())
			.add(Attributes.MOVEMENT_SPEED, s.speed())
			.add(Attributes.FOLLOW_RANGE, s.followRange())
			.add(Attributes.KNOCKBACK_RESISTANCE, s.knockbackResistance())
			.add(Attributes.STEP_HEIGHT, 1.0)
			.add(Attributes.ATTACK_DAMAGE, Math.max(1, s.attack()));
	}

	/** Does a being that hunts `s.hunts()` go after `target`? (Monsters, but not creepers; giants.) */
	public static boolean hunted(Species s, LivingEntity target) {
		if (s.hunts().contains("monster") && target instanceof Monster && !(target instanceof Creeper)) return true;
		return s.hunts().contains("jotunn") && target instanceof Being b && b.species().jotunn();
	}

	/** Is this one of the friendly Vikings (the warriors, shieldmaidens and the Jarl)? */
	public static boolean folk(Entity e) {
		return e instanceof Being b && b.species().folk();
	}

	public void addGoals(GoalSelector goals, GoalSelector targets) {
		Species s = s();
		goals.addGoal(0, new FloatGoal(this.mob));
		if (this.mob instanceof TamableAnimal tame) {
			goals.addGoal(1, new SitWhenOrderedToGoal(tame));
			if (s.attack() > 0) {
				goals.addGoal(3, new MeleeAttackGoal(this.mob, 1.25, true));
				targets.addGoal(1, new OwnerHurtByTargetGoal(tame));
				targets.addGoal(2, new OwnerHurtTargetGoal(tame));
				targets.addGoal(3, new HurtByTargetGoal(this.mob).setAlertOthers());
				if (!s.hunts().isEmpty()) {
					targets.addGoal(4, new NearestAttackableTargetGoal<>(this.mob, Mob.class, 10, true, false,
						(target, level) -> hunted(s, target) && target.distanceTo(this.mob) < 16));
				}
				if (s.wildHostile()) {
					targets.addGoal(3, new NearestAttackableTargetGoal<>(this.mob, Player.class, 10, true, false, (target, level) -> !tame.isTame()));
					targets.addGoal(4, new NearestAttackableTargetGoal<>(this.mob, AbstractVillager.class, 10, false, false, (target, level) -> !tame.isTame()));
				}
			} else {
				goals.addGoal(2, new PanicGoal(this.mob, 1.3));
			}
			goals.addGoal(5, new FollowOwnerGoal(tame, 1.1, 10.0F, 3.0F));
		} else if (s.attack() > 0) {
			goals.addGoal(3, new MeleeAttackGoal(this.mob, 1.25, true));
		}
		goals.addGoal(8, new WaterAvoidingRandomStrollGoal(this.mob, 0.8));
		goals.addGoal(9, new LookAtPlayerGoal(this.mob, Player.class, 8.0F));
		goals.addGoal(10, new RandomLookAroundGoal(this.mob));
		if (s.hostile()) {
			targets.addGoal(1, new HurtByTargetGoal(this.mob).setAlertOthers());
			targets.addGoal(2, new NearestAttackableTargetGoal<>(this.mob, Player.class, true));
			targets.addGoal(3, new NearestAttackableTargetGoal<>(this.mob, AbstractVillager.class, false));
			targets.addGoal(3, new NearestAttackableTargetGoal<>(this.mob, IronGolem.class, true));
			targets.addGoal(3, new NearestAttackableTargetGoal<>(this.mob, PathfinderMob.class, 10, true, false, (target, level) -> folk(target)));
		}
	}

	/** Hurt: the Jarl rallies every friendly Viking near (speed and strength). Returns how many. */
	public int rally(ServerLevel level) {
		Species.Rally r = s().rally();
		if (r == null || this.rallyCooldown > 0) return 0;
		this.rallyCooldown = r.cooldown() * 20;
		this.being.playAction("cast");
		level.playSound(null, this.mob, SoundEvents.EVOKER_PREPARE_ATTACK, SoundSource.NEUTRAL, 2.0F, 0.7F);
		List<PathfinderMob> folk = level.getEntitiesOfClass(PathfinderMob.class, this.mob.getBoundingBox().inflate(r.radius()), BeingLogic::folk);
		for (PathfinderMob e : folk) {
			e.addEffect(new MobEffectInstance(MobEffects.SPEED, r.seconds() * 20, 0), this.mob);
			e.addEffect(new MobEffectInstance(MobEffects.STRENGTH, r.seconds() * 20, 0), this.mob);
		}
		tellNear(level, r.radius() + 8, "rally");
		return folk.size();
	}

	/** Hurt: the Berserker goes into a rage (speed and strength II). Returns true if it did. */
	public boolean rage(ServerLevel level) {
		Species.Rage r = s().rage();
		if (r == null || this.rallyCooldown > 0) return false;
		this.rallyCooldown = r.cooldown() * 20;
		this.being.playAction("cast");
		level.playSound(null, this.mob, SoundEvents.RAVAGER_ROAR, SoundSource.HOSTILE, 1.5F, 1.2F);
		this.mob.addEffect(new MobEffectInstance(MobEffects.SPEED, r.seconds() * 20, 1), this.mob);
		this.mob.addEffect(new MobEffectInstance(MobEffects.STRENGTH, r.seconds() * 20, 1), this.mob);
		tellNear(level, 24, "rage");
		return true;
	}

	/** After a hit: the Draugr's and the Frost Giant's touch chills (slowness II); the Fire Giant's burns. */
	public void afterHit(Entity target) {
		Species.Chill c = s().chill();
		if (c != null && target instanceof LivingEntity living) living.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, c.seconds() * 20, 1), this.mob);
		Species.Chill b = s().burn();
		if (b != null) target.igniteForSeconds(b.seconds());
	}

	/** Thor calls down lightning on what he fights. Returns true if he did. */
	public boolean thunder(ServerLevel level) {
		Species.Thunder t = s().thunder();
		LivingEntity target = this.mob.getTarget();
		if (t == null || target == null || !target.isAlive() || this.rallyCooldown > 0) return false;
		this.rallyCooldown = t.cooldown() * 20;
		this.being.playAction("cast");
		return strike(level, target.position()) != null;
	}

	/** A bolt of lightning at `at`. */
	public static net.minecraft.world.entity.@org.jspecify.annotations.Nullable LightningBolt strike(ServerLevel level, Vec3 at) {
		var bolt = net.minecraft.world.entity.EntityTypes.LIGHTNING_BOLT.create(level, net.minecraft.world.entity.EntitySpawnReason.TRIGGERED);
		if (bolt == null) return null;
		bolt.snapTo(at);
		level.addFreshEntity(bolt);
		return bolt;
	}

	// ------------------------------------------------------------ boss bar

	private net.minecraft.server.level.@org.jspecify.annotations.Nullable ServerBossEvent bossBar;

	/** The boss bar (Fenrir's, the serpent's), or null for those who aren't bosses. */
	public net.minecraft.server.level.@org.jspecify.annotations.Nullable ServerBossEvent bossBar() {
		if (!s().boss()) return null;
		if (this.bossBar == null) {
			this.bossBar = new net.minecraft.server.level.ServerBossEvent(this.mob.getUUID(), this.mob.getDisplayName(),
				net.minecraft.world.BossEvent.BossBarColor.RED, net.minecraft.world.BossEvent.BossBarOverlay.NOTCHED_10);
		}
		return this.bossBar;
	}

	public void seenBy(ServerPlayer p, boolean seen) {
		var bar = bossBar();
		if (bar == null) return;
		if (seen && !(this.mob instanceof TamableAnimal t && t.isTame())) bar.addPlayer(p);
		else bar.removePlayer(p);
	}

	/** Called when hurt: rally or rage. */
	public void onHurt(ServerLevel level) {
		if ("rally".equals(s().power())) rally(level);
		if ("rage".equals(s().power())) rage(level);
	}

	private void tellNear(ServerLevel level, double radius, String key) {
		for (ServerPlayer p : level.players()) if (p.distanceTo(this.mob) < radius) p.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + "." + key));
	}

	/** Is `from` in front of `self` (within the shields' arc of where it faces)? */
	public static boolean inFront(LivingEntity self, Vec3 from) {
		Vec3 d = from.subtract(self.position()).multiply(1, 0, 1);
		if (d.lengthSqr() < 1.0E-4) return true;
		Vec3 look = Vec3.directionFromRotation(0, self.getYHeadRot());
		double cos = d.normalize().dot(look);
		return cos >= Math.cos(Math.toRadians(SpeciesRegistry.rules().blocking().arc()));
	}

	/**
	 * Would a warrior with a shield catch this blow on it? Only blows (and shots) from
	 * the front, with the warriors' chance; `roll` is the dice (0..1).
	 */
	public boolean wouldBlock(DamageSource source, float roll) {
		if (s().shield() == null) return false;
		Entity from = source.getDirectEntity() != null ? source.getDirectEntity() : source.getEntity();
		if (from == null || from == this.mob) return false;
		Rules.Blocking b = SpeciesRegistry.rules().blocking();
		return roll < b.mobChance() && inFront(this.mob, from.position());
	}

	/** If the warrior blocks the blow: the clang and the raised shield. Returns true if it was blocked. */
	public boolean tryBlock(ServerLevel level, DamageSource source) {
		if (!wouldBlock(source, this.mob.getRandom().nextFloat())) return false;
		level.playSound(null, this.mob, SoundEvents.SHIELD_BLOCK.value(), SoundSource.NEUTRAL, 1.0F, 0.9F + this.mob.getRandom().nextFloat() * 0.2F);
		this.being.playAction("block");
		return true;
	}

	/** The tame Raven's lookout: croaks at its owner when a monster is near. Returns true if it did. */
	public boolean lookout(ServerLevel level) {
		Species.Lookout l = s().lookout();
		if (l == null || this.powerCooldown > 0 || !(this.mob instanceof TamableAnimal t) || !t.isTame() || !(t.getOwner() instanceof ServerPlayer owner)) return false;
		boolean danger = !level.getEntitiesOfClass(LivingEntity.class, this.mob.getBoundingBox().inflate(l.radius()), e -> e instanceof Enemy && e.isAlive()).isEmpty();
		if (!danger) return false;
		this.powerCooldown = l.cooldown() * 20;
		this.being.playAction("squawk");
		level.playSound(null, this.mob, SoundEvents.PARROT_AMBIENT, SoundSource.NEUTRAL, 1.5F, 0.5F);
		owner.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".squawk"));
		return true;
	}

	public void tick(ServerLevel level) {
		var bar = bossBar();
		if (bar != null) {
			bar.setProgress(this.mob.getHealth() / this.mob.getMaxHealth());
			if (this.mob instanceof TamableAnimal t && t.isTame()) bar.removeAllPlayers();
		}
		if (this.mob.tickCount % 10 == 0 && "thunder".equals(s().power())) thunder(level);
		if (this.rallyCooldown > 0) this.rallyCooldown--;
		if (this.powerCooldown > 0) this.powerCooldown--;
		else if (this.mob.tickCount % 10 == 0 && "lookout".equals(s().power())) lookout(level);
	}

	public static SoundEvent sound(String id) {
		return BuiltInRegistries.SOUND_EVENT.getValue(Identifier.parse(id));
	}

	public float voicePitch() {
		Species.Sounds so = s().sounds();
		return so.pitchMin() + this.mob.getRandom().nextFloat() * (so.pitchMax() - so.pitchMin());
	}

	public String animation(String name) {
		return "animation." + Vikings.MOD_ID + "." + s().id() + "." + name;
	}

	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		Species s = s();
		controllers.add(new AnimationController<>("move", 4, state -> {
			Vec3 v = state.getDataOrDefault(DataTickets.VELOCITY, Vec3.ZERO);
			double speed = Math.sqrt(v.x * v.x + v.z * v.z) * 20;
			String anim = speed > 4 && s.hasAnimation("run") ? "run" : speed > 0.4 && s.hasAnimation("walk") ? "walk" : "idle";
			return state.setAndContinue(RawAnimation.begin().thenLoop(animation(anim)));
		}));
		AnimationController<?> action = new AnimationController<>("action", 2, state -> PlayState.STOP);
		for (String extra : List.of("attack", "cast", "squawk", "block")) {
			if (s.hasAnimation(extra)) action.triggerableAnim(extra, RawAnimation.begin().thenPlay(animation(extra)));
		}
		controllers.add(action);
	}
}
