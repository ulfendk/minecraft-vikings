package dk.ulfen.vikings;

import java.util.HashMap;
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
import org.jspecify.annotations.Nullable;

/**
 * The Midgard Serpent rises: now and then, when a player sails a ship far out over deep water,
 * Jörmungandr comes up out of the deep near them (as scripts/serpent.js on Bedrock).
 */
public final class SerpentRising {
	private static final Map<UUID, Long> LAST = new HashMap<>();

	private SerpentRising() {}

	/** Blocks of water under `at`, counting down from the surface (found within 4 blocks below). */
	public static int depth(ServerLevel level, BlockPos at) {
		BlockPos p = at;
		for (int k = 0; k < 4 && !level.getFluidState(p).is(FluidTags.WATER); k++) p = p.below();
		int d = 0;
		while (d < 64 && level.getFluidState(p.below(d)).is(FluidTags.WATER)) d++;
		return d;
	}

	/** Jörmungandr rises a little way off, a few blocks under the surface. Returns it, or null if no deep water. */
	public static @Nullable Mob rise(ServerLevel level, BlockPos at) {
		Rules.Serpent s = SpeciesRegistry.rules().serpent();
		for (int k = 0; k < 8; k++) {
			double a = level.getRandom().nextDouble() * Math.PI * 2;
			BlockPos p = BlockPos.containing(at.getX() + Math.cos(a) * s.distance(), at.getY(), at.getZ() + Math.sin(a) * s.distance());
			if (depth(level, p) < 6) continue;
			Mob m = VikingRegistry.type("jormungandr").create(level, EntitySpawnReason.EVENT);
			if (m == null) return null;
			m.snapTo(p.getX() + 0.5, p.getY() - 4, p.getZ() + 0.5, level.getRandom().nextFloat() * 360, 0);
			level.addFreshEntity(m);
			for (ServerPlayer pl : level.players()) {
				if (pl.blockPosition().distSqr(at) > 96 * 96) continue;
				pl.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".serpent"));
				level.playSound(null, pl.blockPosition(), SoundEvents.ELDER_GUARDIAN_CURSE, SoundSource.HOSTILE, 1.5F, 0.6F);
			}
			return m;
		}
		return null;
	}

	private static void tick(ServerLevel level) {
		Rules.Serpent s = SpeciesRegistry.rules().serpent();
		if (level.dimension() != Level.OVERWORLD || level.getGameTime() % (s.every() * 20L) != 0) return;
		if (level.getDifficulty() == Difficulty.PEACEFUL) return;
		long now = level.getGameTime();
		for (ServerPlayer p : level.players()) {
			if (!(p.getVehicle() instanceof ShipEntity ship)) continue;
			if (now - LAST.getOrDefault(p.getUUID(), Long.MIN_VALUE / 2) < s.cooldown() * 60L * 20) continue;
			if (level.getRandom().nextInt(s.chance()) != 0) continue;
			if (depth(level, ship.blockPosition()) < s.depth()) continue;
			LAST.put(p.getUUID(), now);
			rise(level, ship.blockPosition());
		}
	}

	static void register() {
		ServerTickEvents.END_LEVEL_TICK.register(SerpentRising::tick);
	}
}
