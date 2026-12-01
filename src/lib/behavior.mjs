// Being spec -> Bedrock behavior-pack files (entity, spawn rules, loot table), plus
// the things that are not beings: the ships and the banners.
//
// A being's `kind` decides how it gets on with you:
//   hostile   - hunts players, villagers, iron golems and the Vikings at home (family `monster`)
//   neutral   - leaves you be unless you hurt it (the Jarl)
//   companion - hire or tame it with its `tame.items`; then it follows, sits, fights
//               for you and (the raven) rides on your shoulder
// Friendly Vikings (family `viking_folk`) go after monsters near them (`hunts`).
// Their powers (the Jarl's rally, the berserker's rage, the draugr's chill, the
// raven's lookout) and the shields are in the Script API (scripts/crew.js, shields.js).
import { NS } from './constants.mjs';

/** Prefix vanilla items with minecraft: and our own with the namespace. */
export const itemId = (name) => (name.includes(':') ? name : `minecraft:${name}`);

const fam = (value, subject = 'other') => ({ test: 'is_family', subject, value });
const group = (name) => `${NS}:${name}`;

/** Biome groups used in the specs -> Bedrock biome tags. */
export const BEDROCK_BIOMES = {
  forest: ['forest'],
  dark_forest: ['roofed'],
  plains: ['plains'],
  savanna: ['savanna'],
  jungle: ['jungle'],
  taiga: ['taiga'],
  snowy: ['frozen'],
  peaks: ['mountains'],
  nether: ['nether'],
  deep_ocean: ['deep'],
  swamp: ['swamp'],
  desert: ['desert'],
  badlands: ['mesa'],
  beach: ['beach'],
  ocean: ['ocean'],
  overworld: ['monster'],
};

function movement(m) {
  if (m.water) {
    // A sea monster: swims, never walks, and breaches to strike at ships.
    return {
      'minecraft:underwater_movement': { value: m.speed * 0.15 },
      'minecraft:navigation.generic': { can_swim: true, can_walk: false, can_breach: true, can_sink: false, can_path_over_water: false, avoid_water: false },
      'minecraft:movement.sway': { sway_amplitude: 0 },
      'minecraft:behavior.random_swim': { priority: 7, speed_multiplier: 1.0, xz_dist: 16, y_dist: 6, interval: 40 },
    };
  }
  return {
    'minecraft:movement.basic': {},
    'minecraft:jump.static': {},
    'minecraft:navigation.walk': { can_path_over_water: true, avoid_water: true, avoid_damage_blocks: true, can_open_doors: m.kind === 'hostile' },
    'minecraft:behavior.float': { priority: 0 },
    'minecraft:behavior.random_stroll': { priority: 8, speed_multiplier: 0.8 },
  };
}

function damageSensor(m) {
  const triggers = [];
  if (m.traits.noFall) triggers.push({ cause: 'fall', deals_damage: 'no' });
  if (m.traits.undead) triggers.push({ cause: 'drowning', deals_damage: 'no' });
  // Thunder is the gods' own (and Thor's lightning won't burn his friends).
  if (m.god) triggers.push({ cause: 'lightning', deals_damage: 'no' }, { cause: 'fire', deals_damage: 'no' }, { cause: 'fire_tick', deals_damage: 'no' });
  return triggers.length ? { 'minecraft:damage_sensor': { triggers } } : {};
}

/** Gun: shoots musket balls. Cutlass or bare hands: melee. No attack: nothing. */
function attack(m) {
  const w = m.weapon;
  if (w?.type === 'gun') {
    return {
      'minecraft:shooter': { def: `${NS}:musket_ball` },
      'minecraft:behavior.ranged_attack': {
        priority: 3, burst_shots: w.burst, burst_interval: 0.3, charge_charged_trigger: 0, charge_shoot_trigger: 1,
        attack_interval_min: w.interval[0], attack_interval_max: w.interval[1], attack_radius: w.range,
      },
    };
  }
  if (!m.attack) return {};
  return { 'minecraft:behavior.melee_box_attack': { priority: 3, speed_multiplier: 1.25, track_target: true } };
}

const notPeaceful = { test: 'is_difficulty', operator: '!=', value: 'peaceful' };

/** Who a being goes after unprovoked. */
function targets(m) {
  const within = m.followRange ?? 16;
  let types = [];
  if (m.kind === 'hostile' || m.wild === 'hostile') {
    types = [
      { filters: { all_of: [fam('player'), notPeaceful] }, max_dist: within },
      { filters: { any_of: [fam('villager'), fam('wandering_trader'), fam('irongolem'), fam('viking_folk')] }, max_dist: 16 },
    ];
  } else if (m.hunts) {
    types = [{ filters: { all_of: [{ any_of: m.hunts.map((f) => fam(f)) }, { test: 'is_family', subject: 'other', operator: '!=', value: 'creeper' }] }, max_dist: Math.min(within, 16) }];
  }
  if (!types.length) return {};
  return {
    'minecraft:behavior.nearest_attackable_target': { priority: 2, must_see: true, reselect_targets: true, within_radius: within, entity_types: types },
  };
}

/** Components only a tamed (or wild) companion has. */
function companionGroups(m) {
  return {
    [group('wild')]: {
      'minecraft:despawn': { despawn_from_distance: {} },
      'minecraft:tameable': {
        probability: m.tame.chance,
        tame_items: m.tame.items.map(itemId),
        tame_event: { event: group('on_tame'), target: 'self' },
      },
    },
    [group('tame')]: {
      // Vanilla players carry tame parrots on their shoulders: family parrot_tame.
      ...(m.shoulder ? { 'minecraft:type_family': { family: [m.id, NS, 'parrot_tame', 'mob'] } } : {}),
      'minecraft:is_tamed': {},
      'minecraft:sittable': {},
      'minecraft:leashable': {},
      'minecraft:behavior.stay_while_sitting': { priority: 1 },
      'minecraft:behavior.follow_owner': { priority: 5, speed_multiplier: 1.1, start_distance: 10, stop_distance: 3 },
      ...(m.attack ? {
        'minecraft:behavior.owner_hurt_by_target': { priority: 1 },
        'minecraft:behavior.owner_hurt_target': { priority: 2 },
      } : {}),
    },
  };
}

export function buildEntity(m) {
  const t = m.traits;
  const hostile = m.kind === 'hostile';
  const wildHostile = m.wild === 'hostile';
  const folk = !hostile && !wildHostile && !!m.attack;
  const extra = [...(m.jotunn ? ['jotunn'] : []), ...(m.god ? ['god'] : []), ...(t.undead ? ['undead'] : [])];
  const families = [m.id, NS, ...(hostile ? ['monster', 'viking_foe'] : []), ...(folk ? ['viking_folk'] : []), ...extra, 'mob'];
  const groups = {};
  const events = {};
  const spawned = [];
  if (m.kind === 'companion') {
    Object.assign(groups, companionGroups(m));
    if (wildHostile) {
      // Wild, it is a monster that hunts you; bound (tamed), it is yours.
      Object.assign(groups[group('wild')], { 'minecraft:type_family': { family: [m.id, NS, 'monster', 'viking_foe', ...extra, 'mob'] }, ...targets(m) });
      groups[group('tame')]['minecraft:type_family'] = { family: [m.id, NS, ...extra, 'mob'] };
    }
    events[group('on_tame')] = { remove: { component_groups: [group('wild')] }, add: { component_groups: [group('tame')] } };
    events[group('spawn_tame')] = { remove: { component_groups: [group('wild')] }, add: { component_groups: [group('tame')] } };
    spawned.push(group('wild'));
  }
  // Those called up by a place's markers (and raiders off a longship) stay.
  groups[group('stay')] = { 'minecraft:persistent': {} };
  events[group('stay')] = { add: { component_groups: [group('stay')] } };
  if (spawned.length) events['minecraft:entity_spawned'] = { add: { component_groups: spawned } };

  const components = {
    'minecraft:type_family': { family: families },
    'minecraft:collision_box': { width: m.size[0], height: m.size[1] },
    'minecraft:health': { value: m.health, max: m.health },
    'minecraft:movement': { value: m.speed },
    ...(m.attack ? { 'minecraft:attack': { damage: m.attack } } : {}),
    'minecraft:knockback_resistance': { value: m.knockbackResistance ?? 0 },
    'minecraft:follow_range': { value: m.followRange ?? 16, max: m.followRange ?? 16 },
    'minecraft:experience_reward': { on_death: `query.last_hit_by_player ? ${m.xp} : 0` },
    'minecraft:loot': { table: `loot_tables/entities/${NS}_${m.id}.json` },
    'minecraft:nameable': {},
    'minecraft:physics': {},
    'minecraft:is_hidden_when_invisible': {},
    'minecraft:breathable': t.undead || m.water ? { total_supply: 15, suffocate_time: 0, breathes_water: true, breathes_air: true } : { total_supply: 15, suffocate_time: 0 },
    ...(t.burnsInDaylight ? { 'minecraft:burns_in_daylight': {} } : {}),
    'minecraft:pushable': { is_pushable: true, is_pushable_by_piston: true },
    ...(m.kind !== 'companion' && !m.god ? { 'minecraft:despawn': { despawn_from_distance: {} } } : {}),
    'minecraft:conditional_bandwidth_optimization': {},
    'minecraft:hurt_on_condition': { damage_conditions: [{ filters: { test: 'in_lava', subject: 'self' }, cause: 'lava', damage_per_tick: 4 }] },
    ...damageSensor(m),
    ...movement(m),
    ...attack(m),
    ...(wildHostile ? {} : targets(m)),
    ...(m.boss ? { 'minecraft:boss': { should_darken_sky: false, hud_range: 48 } } : {}),
    ...(t.fireproof ? { 'minecraft:fire_immune': {} } : {}),
    ...(m.flees ? {
      'minecraft:behavior.avoid_mob_type': {
        priority: 4,
        entity_types: [{ filters: { all_of: [fam('player'), { test: 'is_sneaking', subject: 'other', value: false }] }, max_dist: 7, walk_speed_multiplier: 1.0, sprint_speed_multiplier: 1.3 }],
      },
    } : {}),
    ...(m.kind === 'passive' || (m.kind === 'companion' && !m.attack) ? { 'minecraft:behavior.panic': { priority: 1, speed_multiplier: 1.3 } } : {}),
    'minecraft:ambient_sound_interval': { event_name: 'ambient', range: 16, value: m.sounds.interval },
    ...(m.attack || m.weapon ? { 'minecraft:behavior.hurt_by_target': { priority: 1, alert_same_type: true } } : {}),
    'minecraft:behavior.look_at_player': { priority: 9, look_distance: 8, probability: 0.02 },
    'minecraft:behavior.random_look_around': { priority: 10 },
  };

  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: { identifier: `${NS}:${m.id}`, spawn_category: hostile || wildHostile ? 'monster' : m.water ? 'water_creature' : 'creature', is_spawnable: true, is_summonable: true },
      ...(Object.keys(groups).length ? { component_groups: groups } : {}),
      components,
      ...(Object.keys(events).length ? { events } : {}),
    },
  };
}

// ---------------------------------------------------------------- spawning

function spawnCondition(m, s) {
  const tags = s.biomes.flatMap((b) => {
    if (!BEDROCK_BIOMES[b]) throw new Error(`${m.id}: unknown biome group "${b}"`);
    return BEDROCK_BIOMES[b];
  });
  const tests = tags.map((value) => ({ test: 'has_biome_tag', operator: '==', value }));
  const where = {
    night: { 'minecraft:spawns_on_surface': {}, 'minecraft:brightness_filter': { min: 0, max: 7, adjust_for_weather: true } },
    day: { 'minecraft:spawns_on_surface': {}, 'minecraft:brightness_filter': { min: 8, max: 15, adjust_for_weather: false } },
    any: { 'minecraft:spawns_on_surface': {} },
    water: { 'minecraft:spawns_underwater': {}, 'minecraft:height_filter': { min: 20, max: 58 } },
    underground: { 'minecraft:spawns_underground': {}, 'minecraft:brightness_filter': { min: 0, max: 7, adjust_for_weather: true }, 'minecraft:height_filter': { min: -63, max: 20 } },
  }[s.placement];
  if (!where) throw new Error(`${m.id}: unknown placement "${s.placement}"`);
  return {
    ...where,
    ...(m.kind === 'hostile' || m.wild === 'hostile' ? { 'minecraft:difficulty_filter': { min: 'easy', max: 'hard' } } : {}),
    'minecraft:weight': { default: s.weight },
    'minecraft:herd': { min_size: s.group[0], max_size: s.group[1] },
    'minecraft:density_limit': { surface: 2, underground: 2 },
    'minecraft:biome_filter': tests.length === 1 ? tests[0] : { any_of: tests },
  };
}

export function buildSpawnRules(m) {
  return {
    format_version: '1.8.0',
    'minecraft:spawn_rules': {
      description: { identifier: `${NS}:${m.id}`, population_control: m.kind === 'hostile' || m.wild === 'hostile' ? 'monster' : 'animal' },
      conditions: m.spawn.map((s) => spawnCondition(m, s)),
    },
  };
}

// ---------------------------------------------------------------- loot

export function buildLoot(pools) {
  return {
    pools: pools.map((l) => ({
      rolls: 1,
      ...(l.chance ? { conditions: [{ condition: 'random_chance_with_looting', chance: l.chance, looting_multiplier: l.chance / 2 }] } : {}),
      entries: [{
        type: 'item', name: itemId(l.item), weight: 1,
        functions: [{ function: 'set_count', count: { min: l.min, max: l.max } }, ...(l.chance ? [] : [{ function: 'looting_enchant', count: { min: 0, max: 1 } }])],
      }],
    })),
  };
}

// ---------------------------------------------------------------- loot for chests

/** A chest's loot table ({ rolls, entries, always? }, see src/structures.mjs). */
export function buildChestLoot(t) {
  return {
    pools: [
      {
        rolls: { min: t.rolls[0], max: t.rolls[1] },
        entries: t.entries.map((l) => ({ type: 'item', name: itemId(l.item), weight: l.weight, functions: [{ function: 'set_count', count: { min: l.min, max: l.max } }] })),
      },
      ...(t.always ?? []).map((l) => ({ rolls: 1, entries: [{ type: 'item', name: itemId(l.item), weight: 1, functions: [{ function: 'set_count', count: { min: l.min, max: l.max } }] }] })),
    ],
  };
}

// ---------------------------------------------------------------- things

/** Only players' blows (and explosions, for ships) hurt it. */
const onlyPlayers = (extra = []) => ({
  'minecraft:damage_sensor': {
    triggers: [
      { on_damage: { filters: fam('player') }, cause: 'entity_attack', deals_damage: 'yes' },
      ...extra,
      { cause: 'all', deals_damage: 'no' },
    ],
  },
});

/**
 * A ship: no gravity and no input of its own. scripts/ships.js sails it every tick
 * with the shared sea model (sea.js) from the helmsman's keys, and sets `sailing`,
 * which shows the sails set or furled.
 */
export function buildShip(s) {
  const seats = s.seats.map((position) => ({ position, min_rider_count: 0, max_rider_count: s.seats.length, lock_rider_rotation: 0, third_person_camera_radius: 4 + s.scale * 3 }));
  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: {
        identifier: `${NS}:${s.id}`, is_spawnable: false, is_summonable: true,
        properties: { [`${NS}:sailing`]: { type: 'bool', default: false, client_sync: true } },
      },
      components: {
        'minecraft:type_family': { family: [s.id, NS, 'ship', 'inanimate'] },
        'minecraft:collision_box': { width: s.size[0], height: s.size[1] },
        'minecraft:health': { value: s.health, max: s.health },
        'minecraft:physics': { has_gravity: false },
        'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:knockback_resistance': { value: 1 },
        'minecraft:nameable': {},
        'minecraft:persistent': {},
        'minecraft:breathable': { breathes_air: true, breathes_water: true, suffocate_time: 0, total_supply: 15 },
        'minecraft:rideable': {
          seat_count: s.seats.length, crouching_skip_interact: true, pull_in_entities: false, family_types: ['player'],
          interact_text: `action.interact.${NS}.board`, seats,
        },
        'minecraft:loot': { table: `loot_tables/entities/${NS}_${s.id}.json` },
        ...onlyPlayers([{ cause: 'entity_explosion', deals_damage: 'yes' }, { cause: 'block_explosion', deals_damage: 'yes' }, { cause: 'override', deals_damage: 'yes' }]),
        'minecraft:conditional_bandwidth_optimization': { default_values: { max_optimized_distance: 0, max_dropped_ticks: 0, use_motion_prediction_hints: true } },
      },
    },
  };
}

/** A banner: stands where it was put; only players break it. */
export function buildStanding(c) {
  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: { identifier: `${NS}:${c.id}`, is_spawnable: false, is_summonable: true },
      components: {
        'minecraft:type_family': { family: [c.id, NS, 'inanimate'] },
        'minecraft:collision_box': { width: c.size[0], height: c.size[1] },
        'minecraft:health': { value: c.health, max: c.health },
        'minecraft:physics': {},
        'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: true },
        'minecraft:knockback_resistance': { value: 1 },
        'minecraft:fire_immune': {},
        'minecraft:breathable': { breathes_water: true, total_supply: 15, suffocate_time: 0 },
        'minecraft:persistent': {},
        'minecraft:nameable': {},
        'minecraft:loot': { table: `loot_tables/entities/${NS}_${c.id}.json` },
        ...onlyPlayers(),
      },
    },
  };
}

/**
 * Thor's goat chariot: two seats, no gravity of its own and no input component. The
 * script flies it (scripts/chariot.js): forward goes where the driver looks.
 */
export function buildChariot(c) {
  const no = (cause) => ({ cause, deals_damage: 'no' });
  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: { identifier: `${NS}:${c.id}`, is_spawnable: false, is_summonable: true },
      components: {
        'minecraft:type_family': { family: ['chariot', NS, 'inanimate'] },
        'minecraft:collision_box': { width: c.size[0], height: c.size[1] },
        'minecraft:health': { value: c.health, max: c.health },
        'minecraft:physics': { has_gravity: false },
        'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
        'minecraft:knockback_resistance': { value: 1 },
        'minecraft:rideable': {
          seat_count: c.seats.length,
          controlling_seat: 0,
          crouching_skip_interact: true,
          pull_in_entities: false,
          family_types: ['player'],
          interact_text: `action.interact.${NS}.ride`,
          seats: c.seats.map((position) => ({ position, min_rider_count: 0, max_rider_count: c.seats.length, lock_rider_rotation: 0 })),
        },
        'minecraft:fire_immune': {},
        'minecraft:breathable': { total_supply: 15, suffocate_time: 0, breathes_water: true, breathes_air: true },
        'minecraft:damage_sensor': {
          triggers: [
            no('fall'), no('fly_into_wall'), no('suffocation'), no('drowning'), no('lightning'),
            // Only players can break it (sneak and hit to pick it up, scripts/chariot.js).
            { on_damage: { filters: { test: 'is_family', subject: 'other', operator: '!=', value: 'player' } }, deals_damage: 'no' },
          ],
        },
        'minecraft:loot': { table: `loot_tables/entities/${NS}_${c.id}.json` },
        'minecraft:nameable': {},
        'minecraft:persistent': {},
        'minecraft:conditional_bandwidth_optimization': {
          default_values: { max_optimized_distance: 0, max_dropped_ticks: 0, use_motion_prediction_hints: true },
        },
      },
    },
  };
}
