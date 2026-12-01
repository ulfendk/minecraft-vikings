package dk.ulfen.vikings.item;

import java.util.function.Supplier;

import dk.ulfen.vikings.entity.ShipEntity;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.FluidTags;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;

/** A ship: use it on water and it is put on the surface, facing the way you look. */
public class ShipItem extends Item {
	private final Supplier<EntityType<ShipEntity>> type;

	public ShipItem(Supplier<EntityType<ShipEntity>> type, Properties properties) {
		super(properties);
		this.type = type;
	}

	@Override
	public InteractionResult use(Level level, Player player, InteractionHand hand) {
		BlockHitResult hit = getPlayerPOVHitResult(level, player, ClipContext.Fluid.SOURCE_ONLY);
		if (hit.getType() != HitResult.Type.BLOCK || !level.getFluidState(hit.getBlockPos()).is(FluidTags.WATER)) return InteractionResult.PASS;
		if (!(level instanceof ServerLevel server)) return InteractionResult.SUCCESS;
		ShipEntity ship = this.type.get().create(server, EntitySpawnReason.SPAWN_ITEM_USE);
		if (ship == null) return InteractionResult.FAIL;
		var pos = hit.getBlockPos();
		ship.snapTo(pos.getX() + 0.5, pos.getY() + 1.0, pos.getZ() + 0.5, player.getYRot(), 0);
		ship.setSea(dk.ulfen.vikings.Sea.State.initial(player.getYRot()));
		server.addFreshEntity(ship);
		server.playSound(null, pos, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 1.0F, 0.6F);
		ItemStack held = player.getItemInHand(hand);
		held.consume(1, player);
		return InteractionResult.SUCCESS;
	}
}
