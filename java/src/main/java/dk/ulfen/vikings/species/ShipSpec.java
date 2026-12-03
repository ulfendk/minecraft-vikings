package dk.ulfen.vikings.species;

import java.util.List;

import dk.ulfen.vikings.Sea;

/** One ship from data/vikings/ships.json (src/vessels.mjs): size, the sea numbers, the seats and how far the hull reaches fore and aft (blocks). */
public record ShipSpec(String id, float scale, float width, float height, double health, Sea.Spec sea, List<List<Double>> seats, double reach) {}
