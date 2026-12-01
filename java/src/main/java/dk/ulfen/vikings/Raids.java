package dk.ulfen.vikings;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import dk.ulfen.vikings.entity.ShipEntity;
import dk.ulfen.vikings.species.Rules;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.FluidTags;
import net.minecraft.world.Difficulty;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.Heightmap;
import org.jspecify.annotations.Nullable;

/**
 * Raids: now and then on a night by the sea, a longship comes ashore near a player and its
 * crew of raiders and a berserker attack. The longship stays where it landed - beat the crew
 * and it is yours. (scripts/raids.js does the same on Bedrock.)
 */
public final class Raids {
	private static final Map<UUID, Long> LAST = new HashMap<>();

	private Raids() {}

	/** Where a raid lands: the ship on deep water, the crew on dry land a little way towards the player. */
	public record Landing(BlockPos water, BlockPos land, float yaw) {}

	/** The top block at (x, z), water included, looking down from no higher than `fromY`. */
	private static BlockPos top(ServerLevel level, int x, int z, int fromY) {
		BlockPos p = new BlockPos(x, Math.min(level.getHeight(Heightmap.Types.WORLD_SURFACE, x, z) - 1, fromY), z);
		while (p.getY() > level.getMinY() && level.getBlockState(p).isAir()) p = p.below();
		return p;
	}

	private static boolean water(ServerLevel level, BlockPos p) {
		return level.getFluidState(p).is(FluidTags.WATER);
	}

	public static @Nullable Landing findLanding(ServerLevel level, BlockPos at, int near, int far) {
		int start = level.getRandom().nextInt(16);
		for (int d = near; d <= far; d += 4) {
			for (int k = 0; k < 16; k++) {
				double a = ((start + k) / 16.0) * Math.PI * 2;
				int wx = (int) Math.floor(at.getX() + Math.cos(a) * d), wz = (int) Math.floor(at.getZ() + Math.sin(a) * d);
				BlockPos w = top(level, wx, wz, at.getY() + 4);
				if (!water(level, w) || !water(level, w.below())) continue;
				for (int s = 1; s <= 14; s++) {
					int lx = (int) Math.floor(wx - Math.cos(a) * s), lz = (int) Math.floor(wz - Math.sin(a) * s);
					BlockPos l = top(level, lx, lz, at.getY() + 4);
					if (water(level, l) || !level.getFluidState(l).isEmpty()) continue;
					if (Math.abs(l.getY() - w.getY()) > 4) break;
					return new Landing(w, l, (float) Sea.yawTo(wx, wz, lx, lz));
				}
			}
		}
		return null;
	}

	/** The raid itself: the longship, its crew and the horn. Returns the crew. */
	public static List<Mob> raid(ServerLevel level, Landing landing) {
		Rules.Raid r = SpeciesRegistry.rules().raid();
		ShipEntity ship = VikingRegistry.SHIPS.get("longship").create(level, EntitySpawnReason.EVENT);
		if (ship != null) {
			BlockPos w = landing.water();
			ship.snapTo(w.getX() + 0.5, w.getY() + 1.0, w.getZ() + 0.5, landing.yaw(), 0);
			ship.setSea(Sea.State.initial(landing.yaw()));
			level.addFreshEntity(ship);
		}
		List<Mob> crew = new ArrayList<>();
		BlockPos l = landing.land();
		for (int k = 0; k < r.crew().size(); k++) {
			Mob m = VikingRegistry.type(r.crew().get(k)).create(level, EntitySpawnReason.EVENT);
			if (m == null) continue;
			m.snapTo(l.getX() + 0.5 + (k % 2), l.getY() + 1.0, l.getZ() + 0.5 + k / 2, level.getRandom().nextFloat() * 360, 0);
			m.setPersistenceRequired();
			level.addFreshEntity(m);
			crew.add(m);
		}
		for (ServerPlayer p : level.players()) {
			if (p.blockPosition().distSqr(l) > 96 * 96) continue;
			level.playSound(null, p.blockPosition(), SoundEvents.RAID_HORN.value(), SoundSource.HOSTILE, 4.0F, 1.0F);
			p.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".raid"));
		}
		return crew;
	}

	private static void tick(ServerLevel level) {
		Rules.Raid r = SpeciesRegistry.rules().raid();
		if (level.dimension() != Level.OVERWORLD || level.getGameTime() % (r.every() * 20L) != 0) return;
		if (level.getDifficulty() == Difficulty.PEACEFUL) return;
		long time = level.getDefaultClockTime() % 24000;
		if (time < 13000 || time > 22500) return;
		long now = level.getGameTime();
		for (ServerPlayer p : level.players()) {
			if (now - LAST.getOrDefault(p.getUUID(), Long.MIN_VALUE / 2) < r.cooldown() * 60L * 20) continue;
			if (level.getRandom().nextInt(r.chance()) != 0) continue;
			Landing landing = findLanding(level, p.blockPosition(), r.near(), r.far());
			if (landing == null) continue;
			LAST.put(p.getUUID(), now);
			raid(level, landing);
		}
	}

	static void register() {
		ServerTickEvents.END_LEVEL_TICK.register(Raids::tick);
	}
}
