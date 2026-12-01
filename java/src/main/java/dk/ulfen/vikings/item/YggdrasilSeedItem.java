package dk.ulfen.vikings.item;

import java.util.List;

import dk.ulfen.vikings.VikingRegistry;
import dk.ulfen.vikings.Vikings;
import dk.ulfen.vikings.species.Rules;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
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
import net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings;
import net.minecraft.world.level.levelgen.structure.templatesystem.StructureTemplate;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/** A Yggdrasil Seed: the world tree grows in front of you, the gods at its roots (as scripts/gods.js on Bedrock). */
public class YggdrasilSeedItem extends Item {
	public YggdrasilSeedItem(Properties props) {
		super(props);
	}

	/** Grows the tree with its middle at `centre` (its ground at centre's height). Returns its corner. */
	public static @Nullable BlockPos grow(ServerLevel level, BlockPos centre) {
		StructureTemplate t = level.getStructureTemplateManager().get(VikingRegistry.id("yggdrasil")).orElse(null);
		if (t == null) return null;
		Rules.Place p = SpeciesRegistry.rules().places().yggdrasil();
		List<Integer> size = p.size();
		BlockPos corner = centre.offset(-size.get(0) / 2, -p.skirt(), -size.get(2) / 2);
		t.placeInWorld(level, corner, corner, new StructurePlaceSettings(), level.getRandom(), Block.UPDATE_ALL);
		return corner;
	}

	@Override
	public InteractionResult use(Level level, Player player, InteractionHand hand) {
		if (!(level instanceof ServerLevel server)) return InteractionResult.SUCCESS;
		int ahead = SpeciesRegistry.rules().places().yggdrasil().seedAhead();
		Vec3 d = player.getViewVector(1.0F).multiply(1, 0, 1).normalize();
		BlockPos centre = BlockPos.containing(player.getX() + d.x * ahead, player.getY(), player.getZ() + d.z * ahead);
		if (grow(server, centre) == null) return InteractionResult.FAIL;
		player.getItemInHand(hand).consume(1, player);
		player.sendOverlayMessage(Component.translatable(Vikings.MOD_ID + ".seed.grown"));
		server.playSound(null, centre, SoundEvents.PLAYER_LEVELUP, SoundSource.PLAYERS, 1.0F, 0.6F);
		return InteractionResult.SUCCESS;
	}
}
