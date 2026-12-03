package dk.ulfen.vikings.test;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.List;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import dk.ulfen.vikings.VikingRegistry;
import dk.ulfen.vikings.Sea;
import dk.ulfen.vikings.Raids;
import dk.ulfen.vikings.entity.Being;
import dk.ulfen.vikings.entity.FlagEntity;
import dk.ulfen.vikings.entity.HostileViking;
import dk.ulfen.vikings.entity.Raven;
import dk.ulfen.vikings.entity.ShipEntity;
import dk.ulfen.vikings.entity.VikingWarrior;
import dk.ulfen.vikings.entity.Serpent;
import dk.ulfen.vikings.entity.Chariot;
import dk.ulfen.vikings.entity.BeingLogic;
import dk.ulfen.vikings.SerpentRising;
import dk.ulfen.vikings.item.YggdrasilSeedItem;
import net.minecraft.world.effect.MobEffectInstance;
import dk.ulfen.vikings.item.LonghouseKitItem;
import dk.ulfen.vikings.species.Gear;
import dk.ulfen.vikings.species.ShipSpec;
import dk.ulfen.vikings.species.Species;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.item.Items;
import net.minecraft.core.component.DataComponents;
import net.minecraft.world.item.component.ItemAttributeModifiers;
import net.minecraft.core.registries.Registries;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

/**
 * Server-side checks run by `./gradlew runGameTest` (and in CI): every being spawns as the
 * right kind and size, the sea model matches the Bedrock one, the longship sails, shields
 * block (from the front only), helmets are helmets, warriors are hired and ravens tamed, the
 * Jarl rallies, the berserker rages and the draugr chills, the Longhouse Kit turns its door
 * towards you, raids come ashore, and the three places bring their people.
 */
public class VikingGameTests {
	private static <T extends Mob> T spawn(GameTestHelper helper, String id, int x, int z) {
		T m = helper.spawn(VikingRegistry.<T>type(id), new BlockPos(x, 1, z));
		m.setNoAi(true);
		return m;
	}

	@GameTest(maxTicks = 100)
	public void everyBeingSpawns(GameTestHelper helper) {
		int x = 1;
		for (Species s : SpeciesRegistry.all()) {
			Mob m = spawn(helper, s.id(), x % 8, 1 + (x / 8) * 4);
			x += 2;
			Class<?> expected = s.water() ? Serpent.class : s.hostile() ? HostileViking.class : s.shoulder() ? Raven.class : VikingWarrior.class;
			if (!expected.isInstance(m)) helper.fail(s.id() + " is a " + m.getClass().getSimpleName());
			if (Math.abs(m.getBbHeight() - s.height()) > 0.01F) helper.fail(s.id() + " is " + m.getBbHeight() + " tall, expected " + s.height());
			if (Math.abs(m.getMaxHealth() - s.health()) > 0.01) helper.fail(s.id() + " has " + m.getMaxHealth() + " health");
		}
		helper.succeed();
	}

	/** Sea.java agrees with src/lib/sea.mjs on every fixture tools/java.mjs wrote. */
	@GameTest(maxTicks = 20)
	public void seaMatchesJs(GameTestHelper helper) {
		JsonArray fixtures;
		try (InputStream in = VikingGameTests.class.getResourceAsStream("/data/vikings/sea_fixtures.json")) {
			fixtures = new Gson().fromJson(new InputStreamReader(in, StandardCharsets.UTF_8), JsonArray.class);
		} catch (IOException e) {
			throw new IllegalStateException(e);
		}
		int checked = 0;
		for (JsonElement el : fixtures) {
			JsonObject f = el.getAsJsonObject();
			ShipSpec ship = SpeciesRegistry.ship(f.get("ship").getAsString());
			JsonObject w = f.getAsJsonObject("wind");
			Sea.Env env = new Sea.Env(true, false, false, new Sea.Wind(w.get("yaw").getAsDouble(), w.get("strength").getAsDouble()));
			Sea.State s = Sea.State.initial(f.get("start").getAsDouble());
			JsonArray inputs = f.getAsJsonArray("inputs"), states = f.getAsJsonArray("states");
			for (int t = 0; t < inputs.size(); t++) {
				JsonArray in = inputs.get(t).getAsJsonArray(), want = states.get(t).getAsJsonArray();
				Sea.Step r = Sea.step(s, in.get(0).getAsInt(), in.get(1).getAsInt(), ship.sea(), env);
				s = r.state();
				double[] got = { s.yaw(), s.speed(), s.sail(), r.vx(), r.vz() };
				for (int k = 0; k < got.length; k++) {
					if (Math.abs(got[k] - want.get(k).getAsDouble()) > 1e-4) helper.fail(ship.id() + " tick " + t + " value " + k + ": " + got[k] + " vs " + want.get(k));
				}
				checked++;
			}
		}
		if (checked == 0) helper.fail("No sea fixtures");
		helper.succeed();
	}

	/** A longship on open water (a pool well longer than she is) sails ahead with full sail. */
	@GameTest(maxTicks = 200)
	public void longshipSails(GameTestHelper helper) {
		BlockPos corner = helper.absolutePos(new BlockPos(-20, 30, -20));
		for (int x = 0; x < 48; x++) for (int z = 0; z < 48; z++) {
			helper.getLevel().setBlock(corner.offset(x, 0, z), Blocks.STONE.defaultBlockState(), 2);
			helper.getLevel().setBlock(corner.offset(x, 1, z), Blocks.WATER.defaultBlockState(), 2);
		}
		ShipEntity ship = helper.spawn(VikingRegistry.SHIPS.get("longship"), new BlockPos(4, 32, 4));
		Vec3 start = ship.position();
		ship.testInput = new int[] { 1, 0 };
		helper.succeedWhen(() -> helper.assertTrue(ship.position().distanceTo(start) > 1.0 && ship.sea().sail() > 0.5, "The longship has not sailed: " + ship.position()));
	}

	/** A færing rowed hard at the shore stops dead with its bow at the land, not in it. */
	@GameTest(maxTicks = 300)
	public void shipRamsLand(GameTestHelper helper) {
		for (int x = 0; x < 8; x++) for (int z = 0; z < 8; z++) {
			helper.setBlock(new BlockPos(x, 1, z), x < 6 ? Blocks.WATER : Blocks.STONE);
			helper.setBlock(new BlockPos(x, 2, z), x < 6 ? Blocks.AIR : Blocks.STONE);
		}
		ShipEntity ship = helper.spawn(VikingRegistry.SHIPS.get("faering"), new BlockPos(1, 2, 4));
		ship.setYRot(-90);
		ship.setSea(Sea.State.initial(-90));
		ship.testInput = new int[] { 1, 0 };
		double shore = helper.absolutePos(new BlockPos(6, 0, 0)).getX();
		helper.runAfterDelay(200, () -> {
			if (!ship.isAlive()) helper.fail("The ship is gone");
			if (ship.getX() + ship.spec.reach() > shore + 0.6) helper.fail("The bow ran " + (ship.getX() + ship.spec.reach() - shore) + " blocks into the land");
			if (ship.getX() < shore - ship.spec.reach() - 1.5) helper.fail("The ship never reached the shore: " + ship.getX());
			if (ship.sea().speed() != 0) helper.fail("The ship is still pushing at the land: " + ship.sea().speed());
			helper.succeed();
		});
	}

	/** Shields block like a vanilla shield; a warrior catches blows from the front, never from behind. */
	@GameTest(maxTicks = 40)
	public void shieldsBlock(GameTestHelper helper) {
		for (Gear g : SpeciesRegistry.gear()) {
			if (!g.kind().equals("shield")) continue;
			ItemStack stack = new ItemStack(VikingRegistry.item(g.id()));
			if (stack.get(DataComponents.BLOCKS_ATTACKS) == null) helper.fail(g.id() + " does not block");
			if (stack.getMaxDamage() < 100) helper.fail(g.id() + " has no durability");
		}
		VikingWarrior w = spawn(helper, "viking_warrior", 2, 2);
		HostileViking raider = spawn(helper, "viking_raider", 2, 4);
		w.setYRot(0);
		w.setYHeadRot(0);
		w.yBodyRot = 0;
		var front = helper.getLevel().damageSources().mobAttack(raider);
		if (!w.logic().wouldBlock(front, 0)) helper.fail("The warrior did not block a blow from the front");
		if (w.logic().wouldBlock(front, 0.99F)) helper.fail("The warrior blocked beyond his chance");
		raider.teleportTo(raider.getX(), raider.getY(), w.getZ() - 2);
		if (w.logic().wouldBlock(front, 0)) helper.fail("The warrior blocked a blow from behind");
		helper.succeed();
	}

	/** Banners spawn; helmets are helmets; the blocks are there. */
	@GameTest(maxTicks = 60)
	public void gearWorks(GameTestHelper helper) {
		for (var type : VikingRegistry.FLAGS.values()) if (!(helper.spawn(type, new BlockPos(1, 1, 1)) instanceof FlagEntity)) helper.fail("Banner");
		for (String hat : List.of("viking_helmet", "jarls_helmet", "bear_pelt")) {
			ItemStack stack = new ItemStack(VikingRegistry.item(hat));
			var equippable = stack.get(DataComponents.EQUIPPABLE);
			if (equippable == null || equippable.slot() != EquipmentSlot.HEAD) helper.fail(hat + " is not worn on the head");
			double armor = stack.getOrDefault(DataComponents.ATTRIBUTE_MODIFIERS, ItemAttributeModifiers.EMPTY).compute(Attributes.ARMOR, 0, EquipmentSlot.HEAD);
			if (armor < 1) helper.fail(hat + " gives no armour as a helmet");
		}
		for (String b : List.of("thatch", "wattle_and_daub", "carved_planks", "runestone", "raven_wall_shield")) {
			if (VikingRegistry.BLOCKS.get(b) == null) helper.fail("No block " + b);
		}
		helper.setBlock(new BlockPos(3, 1, 3), VikingRegistry.BLOCKS.get("thatch"));
		helper.succeed();
	}

	/** Warriors take hacksilver and follow; ravens take rotten flesh and perch. */
	@GameTest(maxTicks = 100)
	public void hireAndTame(GameTestHelper helper) {
		var player = helper.makeMockServerPlayerInLevel();
		VikingWarrior w = spawn(helper, "viking_warrior", 2, 2);
		player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(VikingRegistry.item("hacksilver"), 64));
		for (int k = 0; k < 60 && !w.isTame(); k++) w.mobInteract(player, InteractionHand.MAIN_HAND);
		if (!w.isTame() || !w.isOwnedBy(player)) helper.fail("The warrior was not hired");
		Raven r = spawn(helper, "raven", 4, 4);
		player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(Items.ROTTEN_FLESH, 64));
		for (int k = 0; k < 60 && !r.isTame(); k++) r.mobInteract(player, InteractionHand.MAIN_HAND);
		if (!r.isTame() || !r.isOwnedBy(player)) helper.fail("The raven was not tamed");
		if (!r.perch(player) || !r.isPerched()) helper.fail("The raven did not perch");
		helper.succeed();
	}

	/** The Jarl rallies his people; the berserker rages; the draugr chills. */
	@GameTest(maxTicks = 60)
	public void powers(GameTestHelper helper) {
		VikingWarrior jarl = spawn(helper, "viking_jarl", 2, 2);
		VikingWarrior maid = spawn(helper, "shieldmaiden", 4, 2);
		if (jarl.logic().rally(helper.getLevel()) < 2) helper.fail("The rally reached no one");
		if (maid.getActiveEffects().isEmpty()) helper.fail("The shieldmaiden was not rallied");
		HostileViking berserker = spawn(helper, "berserker", 2, 5);
		if (!berserker.logic().rage(helper.getLevel()) || berserker.getActiveEffects().isEmpty()) helper.fail("The berserker did not rage");
		HostileViking draugr = spawn(helper, "draugr", 5, 5);
		draugr.logic().afterHit(maid);
		if (!maid.hasEffect(MobEffects.SLOWNESS)) helper.fail("The draugr's touch did not chill");
		helper.succeed();
	}

	/** The kit builds the longhouse with its doorway where you asked, whichever way it is turned. */
	@GameTest(maxTicks = 40)
	public void kitBuildsTowardsYou(GameTestHelper helper) {
		// High above the test area, so the houses don't land in the other tests.
		BlockPos door = helper.absolutePos(new BlockPos(4, 60, 4));
		for (Direction facing : List.of(Direction.NORTH, Direction.EAST)) {
			BlockPos d = facing == Direction.NORTH ? door : door.offset(40, 0, 0);
			if (LonghouseKitItem.build(helper.getLevel(), d, LonghouseKitItem.turnFor(facing)) == null) helper.fail("No longhouse template");
			if (!helper.getLevel().getBlockState(d).isAir()) helper.fail("The doorway is blocked (" + facing + "): " + helper.getLevel().getBlockState(d));
			if (!helper.getLevel().getBlockState(d.above(2)).is(Blocks.SPRUCE_PLANKS)) helper.fail("No gable over the door (" + facing + "): " + helper.getLevel().getBlockState(d.above(2)));
			BlockPos inside = d.relative(facing, 2);
			if (!helper.getLevel().getBlockState(inside.above(7)).is(VikingRegistry.BLOCKS.get("thatch"))) helper.fail("The house is not behind the door (" + facing + "): " + helper.getLevel().getBlockState(inside.above(7)));
		}
		helper.succeed();
	}

	/** A raid finds water near a player and comes ashore with its crew. */
	@GameTest(maxTicks = 40)
	public void raidComesAshore(GameTestHelper helper) {
		for (int x = 4; x < 8; x++) for (int z = 0; z < 8; z++) for (int y = 1; y <= 2; y++) helper.setBlock(new BlockPos(x, y, z), Blocks.WATER);
		for (int x = 0; x < 4; x++) for (int z = 0; z < 8; z++) helper.setBlock(new BlockPos(x, 2, z), Blocks.GRASS_BLOCK);
		ServerLevel level = helper.getLevel();
		Raids.Landing landing = Raids.findLanding(level, helper.absolutePos(new BlockPos(1, 3, 3)), 4, 6);
		BlockPos probe = helper.absolutePos(new BlockPos(5, 0, 3));
		if (landing == null) helper.fail("No landing found; surface at " + probe + " is y " + level.getHeight(net.minecraft.world.level.levelgen.Heightmap.Types.WORLD_SURFACE, probe.getX(), probe.getZ()) + ", " + level.getBlockState(probe.above(2)));
		List<Mob> crew = Raids.raid(level, landing);
		if (crew.size() != SpeciesRegistry.rules().raid().crew().size()) helper.fail(crew.size() + " raiders");
		if (level.getEntitiesOfClass(ShipEntity.class, new AABB(landing.water()).inflate(3)).isEmpty()) helper.fail("No longship");
		helper.succeed();
	}

	private static void structure(GameTestHelper helper, String name, int people, int chests) {
		if (helper.getLevel().registryAccess().lookupOrThrow(Registries.STRUCTURE).getValue(VikingRegistry.id(name)) == null) helper.fail("No " + name + " structure");
		AABB area = helper.getBounds();
		List<Mob> folk = helper.getLevel().getEntitiesOfClass(Mob.class, area, m -> m instanceof Being);
		if (folk.size() != people) helper.fail(folk.size() + " people in the " + name + ", expected " + people);
		for (Mob p : folk) if (!p.isPersistenceRequired() && p instanceof HostileViking) helper.fail("Someone in the " + name + " may despawn");
		long found = BlockPos.betweenClosedStream(area.deflate(0.5)).filter(p -> helper.getLevel().getBlockState(p).is(Blocks.CHEST)).count();
		if (found != chests) helper.fail(found + " chests in the " + name);
		helper.succeed();
	}

	@GameTest(structure = "vikings:longhouse", maxTicks = 60)
	public void longhouse(GameTestHelper helper) {
		structure(helper, "longhouse", 2, 1);
	}

	@GameTest(structure = "vikings:fortress", maxTicks = 60)
	public void fortress(GameTestHelper helper) {
		structure(helper, "fortress", 8, 4);
	}

	/** The gods take their offerings and give gifts, then make you wait. */
	@GameTest(maxTicks = 40)
	public void godsGiveGifts(GameTestHelper helper) {
		var player = helper.makeMockServerPlayerInLevel();
		player.setGameMode(net.minecraft.world.level.GameType.SURVIVAL);
		VikingWarrior odin = spawn(helper, "odin", 2, 2);
		if (odin.offer(player, new ItemStack(Items.DIRT)) != null) helper.fail("Odin took dirt");
		ItemStack mead = new ItemStack(VikingRegistry.item("mead"), 4);
		ItemStack gift = odin.offer(player, mead);
		if (gift == null || gift.isEmpty()) helper.fail("Odin gave nothing for mead");
		if (mead.getCount() != 3) helper.fail("Odin did not take the mead");
		if (odin.offer(player, mead) != null) helper.fail("Odin gave a second gift at once");
		VikingWarrior idun = spawn(helper, "idun", 4, 4);
		if (idun.offer(player, new ItemStack(Items.BONE_MEAL)) == null) helper.fail("Idun gave nothing for bone meal");
		helper.succeed();
	}

	/** Gleipnir won't hold Fenrir at full strength, but binds him once he is weakened. */
	@GameTest(maxTicks = 40)
	public void fenrirIsBound(GameTestHelper helper) {
		var player = helper.makeMockServerPlayerInLevel();
		VikingWarrior fenrir = spawn(helper, "fenrir", 3, 3);
		player.setItemInHand(InteractionHand.MAIN_HAND, new ItemStack(VikingRegistry.item("gleipnir")));
		fenrir.mobInteract(player, InteractionHand.MAIN_HAND);
		if (fenrir.isTame()) helper.fail("Fenrir was bound at full strength");
		fenrir.setHealth(fenrir.getMaxHealth() * 0.2F);
		fenrir.mobInteract(player, InteractionHand.MAIN_HAND);
		if (!fenrir.isTame() || !fenrir.isOwnedBy(player)) helper.fail("Gleipnir did not bind a weakened Fenrir");
		helper.succeed();
	}

	/** Thor's thunder, Mjölnir's lightning, the fire giant's fire, the chariot's flight, Idun's apple. */
	@GameTest(maxTicks = 60)
	public void godlyPowers(GameTestHelper helper) {
		ServerLevel level = helper.getLevel();
		VikingWarrior thor = spawn(helper, "thor", 2, 2);
		HostileViking giant = spawn(helper, "frost_giant", 5, 5);
		thor.setTarget(giant);
		if (!thor.logic().thunder(level)) helper.fail("Thor called no thunder");
		if (BeingLogic.strike(level, Vec3.atCenterOf(helper.absolutePos(new BlockPos(6, 1, 1)))) == null) helper.fail("No lightning");
		if (!BeingLogic.hunted(thor.species(), giant)) helper.fail("Thor does not hunt giants");
		HostileViking fire = spawn(helper, "fire_giant", 1, 5);
		VikingWarrior maid = spawn(helper, "shieldmaiden", 3, 6);
		fire.logic().afterHit(maid);
		if (!maid.isOnFire()) helper.fail("The fire giant's blow did not burn");
		if (!fire.fireImmune()) helper.fail("The fire giant burns");
		Vec3 up = Chariot.target(new Vec3(0, 0.6, 0.8), 1, false);
		if (!(up.y > 0 && up.z > 0)) helper.fail("The chariot does not fly where you look");
		if (Chariot.target(new Vec3(0, -1, 0), 1, true).y != 0) helper.fail("The chariot digs in");
		var player = helper.makeMockServerPlayerInLevel();
		player.addEffect(new MobEffectInstance(MobEffects.POISON, 200, 0));
		ItemStack apple = new ItemStack(VikingRegistry.item("iduns_apple"));
		apple.finishUsingItem(level, player);
		if (player.hasEffect(MobEffects.POISON)) helper.fail("Idun's apple did not cure poison");
		if (!player.hasEffect(MobEffects.ABSORPTION)) helper.fail("Idun's apple gave no absorption");
		helper.succeed();
	}

	/** A Yggdrasil Seed grows the tree; deep water is measured for the serpent. */
	@GameTest(maxTicks = 40)
	public void seedAndSea(GameTestHelper helper) {
		ServerLevel level = helper.getLevel();
		BlockPos centre = helper.absolutePos(new BlockPos(4, 100, 4));
		if (YggdrasilSeedItem.grow(level, centre) == null) helper.fail("No Yggdrasil template");
		if (!level.getBlockState(centre.above(5)).is(VikingRegistry.BLOCKS.get("yggdrasil_bark"))) helper.fail("No trunk at the tree's middle: " + level.getBlockState(centre.above(5)));
		for (int y = 1; y <= 3; y++) helper.setBlock(new BlockPos(2, y, 2), Blocks.WATER);
		int d = SerpentRising.depth(level, helper.absolutePos(new BlockPos(2, 4, 2)));
		if (d != 3) helper.fail("The water is " + d + " deep, not 3");
		helper.succeed();
	}

	@GameTest(structure = "vikings:yggdrasil", maxTicks = 60)
	public void yggdrasil(GameTestHelper helper) {
		structure(helper, "yggdrasil", 3, 1);
	}

	@GameTest(structure = "vikings:mound", maxTicks = 60)
	public void mound(GameTestHelper helper) {
		structure(helper, "mound", 2, 1);
	}
}
