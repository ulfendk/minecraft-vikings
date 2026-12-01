package dk.ulfen.vikings.species;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * One block of the mod, from data/vikings/blocks.json (src/blocks.mjs). `kind` is cube or
 * wall; `sound` names a vanilla SoundType field; `box` is a wall plate in pixels
 * (x0, y0, z0, x1, y1, z1), fixed to the wall to its south.
 */
public record BlockSpec(String id, String kind, String sound, String color, float hardness, @Nullable List<Integer> box) {}
