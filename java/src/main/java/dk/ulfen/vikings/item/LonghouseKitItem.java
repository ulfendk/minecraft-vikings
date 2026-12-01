package dk.ulfen.vikings.item;

import java.util.List;

import dk.ulfen.vikings.VikingRegistry;
import dk.ulfen.vikings.Vikings;
import dk.ulfen.vikings.species.Rules;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Mirror;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings;
import net.minecraft.world.level.levelgen.structure.templatesystem.StructureTemplate;

/**
 * The Longhouse Kit: builds the longhouse (the same template as the ones in the world, its
 * warrior and shieldmaiden included) in front of you, its door a few blocks ahead and turned
 * towards you (as scripts/raids.js does on Bedrock).
 */
public class LonghouseKitItem extends Item {
	public LonghouseKitItem(Properties props) {
		super(props);
	}

	/** The turn that puts the door (in the south gable) towards someone looking `facing`. */
	public static Rotation turnFor(Direction facing) {
		return switch (facing) {
			case EAST -> Rotation.CLOCKWISE_90;
			case SOUTH -> Rotation.CLOCKWISE_180;
			case WEST -> Rotation.COUNTERCLOCKWISE_90;
			default -> Rotation.NONE;
		};
	}

	/**
	 * Builds the longhouse with its doorway at `door` (on the ground there), turned by
	 * `rotation`. Returns the corner it was placed at, or null if there is no template.
	 */
	public static BlockPos build(ServerLevel level, BlockPos door, Rotation rotation) {
		StructureTemplate t = level.getStructureTemplateManager().get(VikingRegistry.id("longhouse")).orElse(null);
		if (t == null) return null;
		Rules.Place p = SpeciesRegistry.rules().places().longhouse();
		List<Integer> d = p.door();
		BlockPos local = StructureTemplate.transform(new BlockPos(d.get(0), 0, d.get(1)), Mirror.NONE, rotation, BlockPos.ZERO);
		BlockPos corner = door.offset(-local.getX(), -p.skirt(), -local.getZ());
		StructurePlaceSettings settings = new StructurePlaceSettings().setRotation(rotation).setRotationPivot(BlockPos.ZERO);
		t.placeInWorld(level, corner, corner, settings, level.getRandom(), Block.UPDATE_ALL);
		return corner;
	}

	@Override
	public InteractionResult use(Level level, Player player, InteractionHand hand) {
		if (!(level instanceof ServerLevel server)) return InteractionResult.SUCCESS;
		Direction facing = player.getDirection();
		int ahead = SpeciesRegistry.rules().kit().ahead();
		BlockPos door = player.blockPosition().relative(facing, ahead);
		if (build(server, door, turnFor(facing)) == null) return InteractionResult.FAIL;
		player.getItemInHand(hand).consume(1, player);
		player.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".kit.built"));
		server.playSound(null, door, SoundEvents.PLAYER_LEVELUP, SoundSource.PLAYERS, 0.8F, 1.2F);
		return InteractionResult.SUCCESS;
	}
}
