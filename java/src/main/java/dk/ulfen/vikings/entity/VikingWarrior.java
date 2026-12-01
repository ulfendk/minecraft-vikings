package dk.ulfen.vikings.entity;

import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.vikings.species.Species;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.item.Item;
import dk.ulfen.vikings.Vikings;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.AgeableMob;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.TamableAnimal;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.animal.Animal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import org.jspecify.annotations.Nullable;

/**
 * The friendly Norsemen - the Warrior, the Shieldmaiden and the Jarl - and the gods, who
 * take offerings and give gifts, and Fenrir, hostile until he is bound with Gleipnir.
 * The Norsemen: They keep to their
 * longhouses and fortresses and fight anything hostile that comes near. Give a warrior or
 * a shieldmaiden hacksilver to hire them: then they follow you, sit when told to (use them
 * with an empty hand) and fight at your side. The Jarl can't be hired, and rallies his
 * people when hurt. All of them catch blows from the front on their shields now and then.
 */
public class VikingWarrior extends TamableAnimal implements Being {
	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	private @Nullable Species species;
	private @Nullable BeingLogic logic;

	public VikingWarrior(EntityType<? extends VikingWarrior> type, Level level) {
		super(type, level);
		this.setTame(false, false);
	}

	public boolean isHireItem(ItemStack stack) {
		Species.Tame t = species().tame();
		return t != null && t.items().contains(BuiltInRegistries.ITEM.getKey(stack.getItem()).toString());
	}

	@Override
	public boolean isFood(ItemStack stack) {
		return false;
	}

	/** player -> game time of the last gift this god gave them */
	private final java.util.Map<java.util.UUID, Long> gifts = new java.util.HashMap<>();

	/**
	 * An offering: if this god wants what the player holds (and hasn't given them a gift
	 * lately), it takes it and gives a gift. Returns the item given, or null.
	 */
	public @Nullable ItemStack offer(ServerPlayer player, ItemStack held) {
		Species.Gift gift = species().gift();
		if (gift == null) return null;
		long now = this.level().getGameTime();
		Long last = this.gifts.get(player.getUUID());
		Component name = this.getDisplayName();
		if (last != null && now - last < gift.cooldown() * 20L) {
			player.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".gift.wait", name));
			return null;
		}
		if (gift.wants() != null && !BuiltInRegistries.ITEM.getKey(held.getItem()).toString().equals(gift.wants())) {
			Item wanted = BuiltInRegistries.ITEM.getValue(Identifier.parse(gift.wants()));
			player.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".gift.wants", name, wanted.getName(new ItemStack(wanted))));
			return null;
		}
		if (gift.wants() != null) held.consume(1, player);
		this.gifts.put(player.getUUID(), now);
		int total = gift.gives().stream().mapToInt(Species.Given::weight).sum();
		int roll = this.random.nextInt(total);
		Species.Given given = gift.gives().get(gift.gives().size() - 1);
		for (Species.Given g : gift.gives()) {
			roll -= g.weight();
			if (roll < 0) {
				given = g;
				break;
			}
		}
		int n = given.min() + this.random.nextInt(given.max() - given.min() + 1);
		ItemStack out = new ItemStack(BuiltInRegistries.ITEM.getValue(Identifier.parse(given.item())), n);
		if (!player.getInventory().add(out.copy())) this.spawnAtLocation((ServerLevel) this.level(), out.copy());
		this.level().playSound(null, this, SoundEvents.PLAYER_LEVELUP, SoundSource.NEUTRAL, 1.0F, 0.8F);
		playAction("cast");
		player.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".gift", name));
		return out;
	}

	/** Gleipnir holds only once this being (Fenrir) is weakened. */
	public boolean canBind() {
		Species.Bind b = species().bind();
		return b != null && this.getHealth() <= this.getMaxHealth() * b.below();
	}

	@Override
	public InteractionResult mobInteract(Player player, InteractionHand hand) {
		ItemStack held = player.getItemInHand(hand);
		if (species().gift() != null) {
			if (player instanceof ServerPlayer sp) offer(sp, held);
			return InteractionResult.SUCCESS;
		}
		if (!this.isTame() && species().bind() != null && isHireItem(held)) {
			if (!canBind()) {
				if (player instanceof ServerPlayer sp) sp.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".bind.strong"));
				return InteractionResult.FAIL;
			}
			held.consume(1, player);
			if (this.level() instanceof ServerLevel) {
				this.tame(player);
				this.setTarget(null);
				this.navigation.stop();
				this.setPersistenceRequired();
				this.level().broadcastEntityEvent(this, (byte) 7);
				this.playSound(SoundEvents.ANVIL_LAND, 1.0F, 0.6F);
				if (player instanceof ServerPlayer sp) sp.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".bound"));
			}
			return InteractionResult.SUCCESS;
		}
		if (!this.isTame() && isHireItem(held)) {
			held.consume(1, player);
			if (this.level() instanceof ServerLevel) {
				if (this.random.nextFloat() < species().tame().chance()) {
					this.tame(player);
					this.navigation.stop();
					this.setTarget(null);
					this.level().broadcastEntityEvent(this, (byte) 7);
				} else {
					this.level().broadcastEntityEvent(this, (byte) 6);
				}
			}
			return InteractionResult.SUCCESS;
		}
		if (this.isTame() && this.isOwnedBy(player) && held.isEmpty()) {
			this.setOrderedToSit(!this.isOrderedToSit());
			this.jumping = false;
			this.navigation.stop();
			this.setTarget(null);
			return InteractionResult.SUCCESS;
		}
		return super.mobInteract(player, hand);
	}

	/** Never at a player's throat - unless that player hurt them (or their owner). */
	@Override
	public boolean wantsToAttack(LivingEntity target, LivingEntity owner) {
		if (target instanceof VikingWarrior w && w.isTame() && w.getOwner() == owner) return false;
		return !(target instanceof TamableAnimal t && t.isTame() && t.getOwner() == owner);
	}

	/** The gods don't fear their own thunder. */
	@Override
	public void thunderHit(ServerLevel level, net.minecraft.world.entity.LightningBolt bolt) {
		if (!species().god()) super.thunderHit(level, bolt);
	}

	@Override
	public void startSeenByPlayer(ServerPlayer player) {
		super.startSeenByPlayer(player);
		logic().seenBy(player, true);
	}

	@Override
	public void stopSeenByPlayer(ServerPlayer player) {
		super.stopSeenByPlayer(player);
		logic().seenBy(player, false);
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
	protected int getBaseExperienceReward(ServerLevel level) {
		return species().xp();
	}

	@Override
	public boolean removeWhenFarAway(double distance) {
		// A wild Fenrir roams off; the rest stay at home.
		return species().wildHostile() && !this.isTame() && !this.isPersistenceRequired();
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
