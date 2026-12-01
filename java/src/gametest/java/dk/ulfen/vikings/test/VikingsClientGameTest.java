package dk.ulfen.vikings.test;

import dk.ulfen.vikings.species.Species;
import dk.ulfen.vikings.species.SpeciesRegistry;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;

/**
 * Starts a real client and screenshots the crew in a row, the ships on water and
 * the flags (run with `./gradlew runClientGameTest`; images land in build/run/clientGameTest/screenshots).
 */
public class VikingsClientGameTest implements FabricClientGameTest {
	@Override
	public void runTest(ClientGameTestContext context) {
		try (TestSingleplayerContext world = context.worldBuilder().create()) {
			var server = world.getServer();
			server.runCommand("gamerule doDaylightCycle false");
			server.runCommand("gamerule doMobSpawning false");
			server.runCommand("weather clear");
			server.runCommand("time set 6000");
			context.waitTicks(20);
			int x = -8;
			for (Species s : SpeciesRegistry.all()) {
				server.runCommand("summon vikings:" + s.id() + " " + x + " -60 0 {NoAI:1b,Rotation:[180f,0f]}");
				x += 4;
			}
			server.runCommand("tp @p 0 -58 -9 0 8");
			context.waitTicks(80);
			context.takeScreenshot("vikings_crew");
			// A pool with the three ships and the banners on the shore.
			server.runCommand("fill -20 -61 20 20 -61 50 minecraft:water");
			server.runCommand("summon vikings:faering -12 -60 30 {Rotation:[90f,0f]}");
			server.runCommand("summon vikings:knarr -2 -60 32 {Rotation:[120f,0f]}");
			server.runCommand("summon vikings:longship 10 -60 38 {Rotation:[150f,0f]}");
			server.runCommand("summon vikings:raven_banner -6 -60 15");
			server.runCommand("summon vikings:dragon_banner 0 -60 15");
			server.runCommand("summon vikings:sun_banner 6 -60 15");
			server.runCommand("tp @p 0 -55 4 0 15");
			context.waitTicks(80);
			context.takeScreenshot("vikings_fleet");
		}
	}
}
