package dk.ulfen.vikings.item;

import java.util.function.Supplier;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.phys.Vec3;

/** The banners: put down on the block you use it on, facing the way you look. */
public class PlaceItem extends Item {
	private final Supplier<EntityType<? extends Mob>> type;

	public PlaceItem(Supplier<EntityType<? extends Mob>> type, Properties properties) {
		super(properties);
		this.type = type;
	}

	@Override
	public InteractionResult useOn(UseOnContext context) {
		if (!(context.getLevel() instanceof ServerLevel level)) return InteractionResult.SUCCESS;
		BlockPos pos = context.getClickedPos();
		if (!level.getBlockState(pos).getCollisionShape(level, pos).isEmpty()) pos = pos.relative(context.getClickedFace());
		Player player = context.getPlayer();
		Mob thing = this.type.get().create(level, net.minecraft.world.entity.EntitySpawnReason.SPAWN_ITEM_USE);
		if (thing == null) return InteractionResult.FAIL;
		float yaw = player != null ? player.getYRot() : 0;
		thing.snapTo(Vec3.atBottomCenterOf(pos), yaw, 0);
		thing.setYBodyRot(yaw);
		thing.setYHeadRot(yaw);
		if (!level.noCollision(thing, thing.getBoundingBox())) return InteractionResult.FAIL;
		level.addFreshEntity(thing);
		level.playSound(null, pos, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 1.0F, 0.8F);
		context.getItemInHand().consume(1, player);
		return InteractionResult.SUCCESS;
	}
}
