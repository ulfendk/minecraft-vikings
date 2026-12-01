package dk.ulfen.vikings.entity;

import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.DamageTypeTags;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.player.Player;

/** What the banners have: only players' blows hurt them, and they are gone at once when broken. */
final class Standing {
	private Standing() {}

	/** May `source` hurt it at all? */
	static boolean hurt(Mob thing, ServerLevel level, DamageSource source, float amount) {
		if (source.is(DamageTypeTags.BYPASSES_INVULNERABILITY)) return true;
		return source.getEntity() instanceof Player player && source.getDirectEntity() == player;
	}

	/** Creative players break it with one blow. */
	static float amount(Mob thing, DamageSource source, float amount) {
		return source.getEntity() instanceof Player p && p.hasInfiniteMaterials() ? thing.getMaxHealth() : amount;
	}

	static void tickDeath(Mob thing) {
		if (!thing.level().isClientSide() && !thing.isRemoved()) {
			thing.level().broadcastEntityEvent(thing, (byte) 60);
			thing.remove(Entity.RemovalReason.KILLED);
		}
	}
}
