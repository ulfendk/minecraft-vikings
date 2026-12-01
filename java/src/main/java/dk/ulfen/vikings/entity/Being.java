package dk.ulfen.vikings.entity;

import com.geckolib.animatable.GeoEntity;

import dk.ulfen.vikings.species.Species;

/** One of the mod's beings (a pirate or the parrot): its species and its one-off animations. */
public interface Being extends GeoEntity {
	Species species();

	/** Plays a one-off animation (attack, cast, squawk) if this being has it. */
	default void playAction(String name) {
		if (species().hasAnimation(name)) triggerAnim("action", name);
	}

	BeingLogic logic();
}
