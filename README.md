# Vikings

A Minecraft **Bedrock Edition** add-on and **Java Edition** (Fabric) mod of the Norsemen: sail a færing, a knarr or a dragon-headed longship, carry a painted round shield that really blocks, swing a bearded axe or a Dane axe, hire warriors and shieldmaidens with hacksilver, hold the line when raiders and berserkers come ashore, rob the draugr's burial mounds and find the Jarl in his Trelleborg-style ring fortress.

**Download and info: https://ulfendk.github.io/minecraft-vikings/** (på dansk: https://ulfendk.github.io/minecraft-vikings/da/)

![Everyone](https://ulfendk.github.io/minecraft-vikings/img/lineup.png)

## Features
### Who lives here
| Being | Kind | Where | What it does |
| --- | --- | --- | --- |
| Viking Warrior | Can be hired (hacksilver) | Longhouses, ring fortresses; taiga and snowy lands by day | Spectacle helm, bearded axe, red-and-white shield. Fights anything hostile near; hired, he follows you and fights at your side |
| Shieldmaiden | Can be hired (hacksilver) | The same | Spear and a swirl shield |
| Jarl | Neutral | The great hall of a ring fortress | Gilt helmet, red cloak, Ulfberht sword and the raven shield. Hurt him and he rallies his people (speed and strength) |
| Viking Raider | Hostile | Beaches at night, and the raiding longships | Mail, axe and a black-and-red shield; goes after you, villagers and the Vikings at home |
| Berserker | Hostile | Taiga and snowy lands at night; with the raiders | Bear pelt, Dane axe, no shield. Hurt him and he goes into a rage |
| Draugr | Hostile (undead) | Burial mounds; taiga and snowy lands at night | Rusty mail, glowing blue eyes; its touch chills (slowness). Doesn't burn in the sun |
| Raven | Tameable (rotten flesh) | Taiga, snowy lands and forests | Follows you, croaks a warning when something hostile is near, and rides on your shoulder (sneak and use it) |

Warriors, shieldmaidens, the Jarl and the raiders carry shields: now and then they catch a blow from the front on them.

### Ships
| Ship | Seats | How it goes | Crafting |
| --- | --- | --- | --- |
| Færing | 2 | Rowed: hold W | Spruce planks and sticks |
| Knarr | 4 | A square sail; a hold of casks and chests | Spruce planks, sticks and wool |
| Longship | 10 | The fastest: a striped sail, a dragon on the prow, oars out, shields along the sides | A knarr, round shields, wool and spruce logs |

The first seat is at the steering oar: W sets more sail, S takes it in, A and D steer. Ships sail fastest with the wind on the quarter; the wind veers round the compass over a few days. Sneak and hit a ship (with nobody aboard) to pick it up.

### Places
- **Longhouses** in the plains and taiga: wattle-and-daub walls on a log frame, a thatched roof with crossed gable boards, a hearth, benches, a chest and shields on the walls, a runestone by the door. A warrior and a shieldmaiden live there. The **Longhouse Kit** builds one in front of you, its door towards you.
- **Ring fortresses**, built like Trelleborg: a round earth rampart with a palisade and four gates, two roads crossing at a runestone, a longhouse in each quarter – one the Jarl's hall with his chest – and warriors at the gates. Rare. On Java: `/locate structure vikings:fortress`.
- **Burial mounds**: a grassy mound over a stone chamber, the grave goods in a chest, and the draugr guarding them.
- **Raids**: on a night by the sea, a longship may come ashore near you with three raiders and a berserker. Beat them and the longship is yours.

### Things
| Item | What it does | Crafting |
| --- | --- | --- |
| Round Shield, and the Red and White, Swirl, Raven, Green Cross and Raider shields | Java: hold it up to block, like the vanilla shield. Bedrock: carry it in either hand and sneak – blows from the front are blocked and the shield wears a little | Planks, leather and iron; then a plain shield and dyes |
| Bearded Axe, Dane Axe, Seax, Spear | Weapons; the Dane Axe is two-handed, slow and hits hard | Iron and sticks (the Dane Axe from a Bearded Axe) |
| Ulfberht Sword | Better than diamond | A diamond, an iron block, gold and a stick |
| Viking Helmet, Jarl's Helmet, Bear Pelt | Head armour, 3D when worn (no horns – real Vikings never wore them) | Iron and nuggets; gold and a Viking Helmet; leather and a bone |
| Raven, Dragon and Sun Banners | Banners on poles that flap in the wind | Wool, a feather or gold, sticks |
| Mead | Heals a little and makes you strong – and a little dizzy | A honey bottle and wheat |
| Hacksilver | Hires warriors and shieldmaidens | An iron ingot and a gold nugget |
| Longhouse Kit | Builds a longhouse in front of you | Hay, spruce logs, a spruce door and planks |
| Thatch, Wattle and Daub, Carved Planks, Runestone | Building blocks | Wheat; sticks, clay and dirt; spruce planks and flint; stone and red dye |
| Wall Shields | Painted shields to hang on a wall | A painted shield |

English and Danish texts.

## Install
1. Download `Vikings.mcaddon` from the [latest release](https://github.com/ulfendk/minecraft-vikings/releases/latest).
2. Open it on Windows, Android or iOS. Minecraft imports both packs.
3. In your world settings, turn on **Vikings** under *Behavior Packs*.

Requires Minecraft Bedrock 1.21.90 or newer.

### Java Edition
1. Install [Fabric Loader](https://fabricmc.net/use/installer/) for Minecraft 26.3.
2. Download `vikings-fabric-<version>.jar` from the [latest release](https://github.com/ulfendk/minecraft-vikings/releases/latest), plus [Fabric API](https://modrinth.com/mod/fabric-api) and [GeckoLib](https://modrinth.com/mod/geckolib).
3. Put all three in your `mods` folder.

## Development
Everything is generated from code, the same way as [Pirates](https://github.com/ulfendk/minecraft-pirates): models, textures, icons, animations, blocks and the three structures come from the specs in `src/`, and both editions read the same numbers.

```sh
npm ci
npm run build      # writes build/behavior_pack, build/resource_pack and the Java resources
npm run validate   # static checks, mostly for the resource pack
npm test           # spec checks: recipes, loot, names, shields, ships, the sea model, the structures
npm run preview    # renders every being and ship to build/preview/*.png
npm run package    # dist/*.mcaddon and *.mcpack
npm run site       # the website, in build/site/
npm run test:server  # loads the packs in a Bedrock Dedicated Server and runs the self tests (needs Docker)

cd java                       # Java edition (needs JDK 25; run `npm run build` first)
./gradlew build               # the Fabric mod jar in java/build/libs
./gradlew runGameTest         # server-side game tests: beings, sea model, ships, shields, hiring, powers, the kit, raids, the three places
./gradlew runClientGameTest   # starts a client and screenshots everyone and the fleet
./gradlew runClient           # play it
```

Each being is one spec in `src/creatures/`: its kind, stats, shield, power, hiring items, spawn rules, a body built with `src/lib/giant.mjs`, texture recipes and animations. The shields' designs are in `src/shields.mjs` and paint everything with a shield on it. The ships are in `src/vessels.mjs` and sail by the shared sea model `src/lib/sea.mjs` (ported line for line to `Sea.java`, checked against fixtures). The longhouse, the ring fortress and the burial mound (`src/structures.mjs`) are block layouts that `tools/structure.mjs` writes as a Bedrock `.mcstructure` (placed by a world-generation feature; marker blocks call up the people, since features can't place entities) and as a Java structure template (placed by a jigsaw structure, people included).

On Bedrock the Script API in `src/packs/behavior_pack/scripts/` sails the ships (`ships.js`), blocks blows with shields (`shields.js`, cancelling the hurt before it lands), runs the powers, the raven and the markers (`crew.js`), and the raids and the Longhouse Kit (`raids.js`). On Java the same rules are in `ShipEntity`, `BeingLogic`, `VikingWarrior`, `HostileViking`, `Raven`, `Raids` and `LonghouseKitItem`; the shields are items with the vanilla `blocks_attacks` component.

| Path | What it is |
| --- | --- |
| `src/creatures/` | The seven beings |
| `src/vessels.mjs` | The three ships and the banners |
| `src/shields.mjs`, `src/helmets.mjs` | Shield designs and blocking numbers; the helmets |
| `src/items.mjs`, `src/blocks.mjs` | Items, blocks (with painted textures), recipes and icons |
| `src/structures.mjs` | The longhouse, the ring fortress, the burial mound, chest loot and raids |
| `src/i18n.mjs` | English and Danish texts for the game and the website |
| `src/lib/` | Generators: body plans, model + UV packing, textures, animations, entity JSON, the sea model, pack icon |
| `src/packs/` | Hand-written pack files, including the Script API code in `behavior_pack/scripts/` |
| `tools/` | Build, validation, preview renderer, structures, packaging, website, server test, Java resources |
| `test/` | Spec tests |
| `java/` | The Fabric mod (Java edition) |

### Releases
Bump `version` in `package.json`, add a section to `CHANGELOG.md`, then push a tag such as `v0.1.0`. The release workflow builds and tests both editions, publishes a GitHub Release with the files, and updates the website.

## Support

If you enjoy our mods, you can support us on [GitHub Sponsors](https://github.com/sponsors/ulfendk) or [Buy Me a Coffee](https://buymeacoffee.com/ulfendk).

## License
MIT. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
