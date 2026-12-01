package dk.ulfen.vikings.item;

import dk.ulfen.vikings.entity.BeingLogic;
import dk.ulfen.vikings.species.Gear;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/** Mjölnir: hits hard, and when you use it lightning strikes where you look (as scripts/gods.js on Bedrock). */
public class MjolnirItem extends Item {
	private final Gear.Thunder thunder;

	public MjolnirItem(Gear.Thunder thunder, Properties props) {
		super(props);
		this.thunder = thunder;
	}

	/** Where the lightning falls: what the player looks at, up to the range; null if nothing. */
	public static @Nullable Vec3 target(Player player, double range) {
		HitResult hit = player.pick(range, 1.0F, true);
		if (hit.getType() == HitResult.Type.MISS) return null;
		return hit.getLocation();
	}

	@Override
	public InteractionResult use(Level level, Player player, InteractionHand hand) {
		ItemStack stack = player.getItemInHand(hand);
		if (!(level instanceof ServerLevel server)) return InteractionResult.SUCCESS;
		Vec3 at = target(player, this.thunder.range());
		if (at == null) return InteractionResult.PASS;
		BeingLogic.strike(server, at);
		player.getCooldowns().addCooldown(stack, this.thunder.cooldown() * 20);
		stack.hurtAndBreak(1, player, hand);
		return InteractionResult.SUCCESS;
	}
}
