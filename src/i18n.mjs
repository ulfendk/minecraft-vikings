// In-game texts (both editions) and website texts, in English and Danish.
import { NS } from './lib/constants.mjs';
import { SHIELD_NAMES } from './shields.mjs';
import { DA_BLOCKS } from './blocks.mjs';

export const LOCALES = ['en_US', 'da_DK'];

const GAME = {
  en_US: {
    description: 'Longships, round shields, axes, warriors and shieldmaidens, raiders, berserkers, draugr and ring fortresses.',
    egg: (name) => `${name} Spawn Egg`,
  },
  da_DK: {
    description: 'Langskibe, rundskjolde, økser, krigere og skjoldmøer, plyndrere, bersærker, draugr og ringborge.',
    egg: (name) => `${name}-spawnæg`,
  },
};

/** Messages, as [English, Danish]. Placeholders are %1$s, %2$s… (both editions read them). */
const MESSAGES = {
  itemGroup: ['Vikings', 'Vikinger'],
  'hud.ship': ['Sail %1$s · %2$s km/h · wind to the %3$s', 'Sejl %1$s · %2$s km/t · vind mod %3$s'],
  'hud.rowboat': ['%1$s km/h', '%1$s km/t'],
  'hud.beached': ['Aground! Push off into deeper water', 'På grund! Skub ud på dybere vand'],
  'hud.helm': ['At the steering oar: W more sail · S less sail · A/D steer', 'Ved styreåren: W mere sejl · S mindre sejl · A/D styr'],
  'hud.oars': ['At the oars: W row · S back · A/D steer', 'Ved årerne: W ro · S bak · A/D styr'],
  blocked: ['Blocked!', 'Pareret!'],
  rally: ['"To me, my warriors!" The Jarl rallies his people!', '"Til mig, mine krigere!" Jarlen samler sine folk!'],
  rage: ['The berserker howls and goes into a rage!', 'Bersærken hyler og går amok!'],
  squawk: ['Kraa! The raven warns you!', 'Kra! Ravnen advarer dig!'],
  perch: ['Your raven hops onto your shoulder (sneak to let it down)', 'Din ravn hopper op på din skulder (snig for at sætte den ned)'],
  raid: ['A horn sounds over the water. Raiders are coming ashore!', 'Et horn lyder over vandet. Plyndrere går i land!'],
  'kit.blocked': ['There is no room for the longhouse here', 'Der er ikke plads til langhuset her'],
  'kit.built': ['A longhouse!', 'Et langhus!'],
  'dir.n': ['north', 'nord'], 'dir.ne': ['north-east', 'nordøst'], 'dir.e': ['east', 'øst'], 'dir.se': ['south-east', 'sydøst'],
  'dir.s': ['south', 'syd'], 'dir.sw': ['south-west', 'sydvest'], 'dir.w': ['west', 'vest'], 'dir.nw': ['north-west', 'nordvest'],
};
const INTERACT = { board: ['Board', 'Gå om bord'] };

const DA_ITEMS = {
  bearded_axe: 'Skægøkse',
  dane_axe: 'Daneøkse',
  seax: 'Saks',
  spear: 'Spyd',
  ulfberht: 'Ulfberht-sværd',
  viking_helmet: 'Vikingehjelm',
  jarls_helmet: 'Jarlens hjelm',
  bear_pelt: 'Bjørneskind',
  faering: 'Færing',
  knarr: 'Knarr',
  longship: 'Langskib',
  raven_banner: 'Ravnebanner',
  dragon_banner: 'Dragebanner',
  sun_banner: 'Solbanner',
  mead: 'Mjød',
  hacksilver: 'Hugsølv',
  longhouse_kit: 'Langhussæt',
};

/** Item name in a locale (English names live in src/items.mjs). */
export function itemName(locale, item) {
  if (locale === 'en_US') return item.name;
  if (item.kind === 'shield') return SHIELD_NAMES[item.design][1];
  if (DA_ITEMS[item.id]) return DA_ITEMS[item.id];
  throw new Error(`No Danish name for ${item.id}`);
}

/** Block name in a locale. */
export function blockName(locale, b) {
  if (locale === 'en_US') return b.name;
  const n = b.da ?? DA_BLOCKS[b.id];
  if (!n) throw new Error(`No Danish name for block ${b.id}`);
  return n;
}

/** Names of the beings and things, per locale (the website uses the same). */
export const NAMES = {
  en_US: {
    viking_warrior: 'Viking Warrior', shieldmaiden: 'Shieldmaiden', viking_jarl: 'Jarl', viking_raider: 'Viking Raider',
    berserker: 'Berserker', draugr: 'Draugr', raven: 'Raven',
    faering: 'Færing', knarr: 'Knarr', longship: 'Longship',
    raven_banner: 'Raven Banner', dragon_banner: 'Dragon Banner', sun_banner: 'Sun Banner',
  },
  da_DK: {
    viking_warrior: 'Vikingekriger', shieldmaiden: 'Skjoldmø', viking_jarl: 'Jarl', viking_raider: 'Vikingeplyndrer',
    berserker: 'Bersærk', draugr: 'Draug', raven: 'Ravn',
    faering: 'Færing', knarr: 'Knarr', longship: 'Langskib',
    raven_banner: 'Ravnebanner', dragon_banner: 'Dragebanner', sun_banner: 'Solbanner',
  },
};

/** Bedrock .lang entries as [key, value] pairs (tools/java.mjs converts them for Java). */
export function langEntries(locale, { creatures, items, blocks, things, version }) {
  const g = GAME[locale];
  const n = NAMES[locale];
  const k = locale === 'en_US' ? 0 : 1;
  return [
    ['pack.description', `${g.description} v${version}`],
    ...creatures.flatMap((m) => [
      [`entity.${NS}:${m.id}.name`, n[m.id]],
      [`item.spawn_egg.entity.${NS}:${m.id}.name`, g.egg(n[m.id])],
    ]),
    ...things.map((t) => [`entity.${NS}:${t.id}.name`, n[t.id]]),
    ...items.map((i) => [`item.${NS}:${i.id}.name`, itemName(locale, i)]),
    ...blocks.map((b) => [`tile.${NS}:${b.id}.name`, blockName(locale, b)]),
    ...Object.entries(MESSAGES).filter(([key]) => key !== 'itemGroup').map(([key, v]) => [`${NS}.${key}`, v[k]]),
    ...Object.entries(INTERACT).map(([key, v]) => [`action.interact.${NS}.${key}`, v[k]]),
    [`itemGroup.${NS}`, MESSAGES.itemGroup[k]],
  ];
}

// ---------------------------------------------------------------- website

export const LANGUAGES = {
  en: { label: 'English', dir: '', htmlLang: 'en', dateLocale: 'en-GB', locale: 'en_US' },
  da: { label: 'Dansk', dir: 'da', htmlLang: 'da', dateLocale: 'da-DK', locale: 'da_DK' },
};

const en = {
  allMods: 'All our mods',
  name: 'Vikings',
  title: 'Vikings – Minecraft add-on and mod',
  description: 'Vikings for Minecraft Bedrock and Java Edition: sail a longship with a dragon on its prow, block blows with a painted round shield, swing a bearded axe, hire warriors and shieldmaidens, beat off raiders and berserkers, rob the draugr\'s burial mounds and find the Jarl in his ring fortress. Free download.',
  tagline: 'Raise the striped sail! Row a færing, trade in a knarr or sail a dragon-headed longship, carry a painted round shield that really blocks, hire warriors and shieldmaidens with hacksilver, and hold the line when the raiders come ashore.',
  download: 'iPad, phone, console & Windows: Bedrock',
  downloadJava: 'Mac & PC: Java Edition',
  which: '<b>Which one do I need?</b> Playing on an <b>iPad</b>, iPhone, Android, Xbox, PlayStation, Switch or Minecraft for Windows? That is <b>Bedrock Edition</b> – take the first download. Playing on a computer with the Minecraft <b>Java Edition</b> launcher (Mac, Windows or Linux)? Take the Java download. Not sure? If you bought Minecraft in the App Store or Google Play, it is Bedrock.',
  bedrockTitle: 'Install on iPad, phone, console or Windows (Bedrock)',
  javaTitle: 'Install on Mac or PC (Java Edition)',
  steps: (link) => [
    `<strong>Download</strong> ${link} on your Windows PC, Android phone or tablet, or iPhone or iPad.`,
    '<strong>Open the file.</strong> Minecraft starts and imports both packs.',
    '<strong>Create or edit a world.</strong> Under <em>Behavior Packs</em>, turn on <em>Vikings</em>. The resource pack is added automatically.',
    '<strong>Set sail</strong> – craft a ship and put it on the water – or find a longhouse in the plains and taiga.',
  ],
  javaSteps: (jar, fabric, api, gecko) => [
    `<strong>Install</strong> ${fabric} for Minecraft 26.3.`,
    `<strong>Download</strong> ${jar}, plus ${api} and ${gecko}.`,
    '<strong>Put all three files</strong> in your <em>mods</em> folder and start Minecraft with the Fabric profile.',
    '<strong>Set sail</strong>, or find everything in the <em>Vikings</em> creative tab.',
  ],
  serverNote: (bp, rp) => `Running a server? Use the separate ${bp('behavior pack')} and ${rp('resource pack')}. Xbox, PlayStation and Switch can’t import add-ons from files, but you can join a world or Realm that has the add-on.`,
  upgradeTitle: 'Upgrading to a new version',
  upgradeSteps: [
    '<strong>Download the new version</strong> and open the file. A newer version replaces the one you have, and your worlds use it the next time you load them.',
    '<strong>Still running the old version?</strong> (or Minecraft says it is already installed): go to <em>Settings → Storage</em>, delete Vikings under both <em>Resource Packs</em> and <em>Behavior Packs</em>, then open the new file again.',
    '<strong>Check the world:</strong> in the world’s <em>Edit</em> screen, under <em>Behavior Packs</em> and <em>Resource Packs</em>, make sure Vikings is active. A world you imported or downloaded can carry its own old copy: deactivate it there, save, and activate the new one.',
  ],
  upgradeServer: 'On a server, replace the add-on’s folders in <em>behavior_packs</em> and <em>resource_packs</em> with the new ones and restart it.',
  upgradeJava: 'Delete the old Vikings jar from your <em>mods</em> folder and put the new one in its place. Keep only one version in the folder. If the new version needs a newer Fabric API or GeckoLib, update those too.',
  allVersions: 'All versions',
  latestVersion: 'Latest version',
  released: 'released',
  install: 'Install',
  shipsTitle: 'The ships',
  shipsLede: 'Craft a ship and use it on the water. The first seat is at the steering oar: W sets more sail, S takes it in, A and D steer. A ship sails fastest with the wind on the quarter and slowly into it – the wind veers round the compass over a few days. Sneak and hit a ship (when nobody is aboard) to pick it up.',
  ships: {
    faering: 'A little rowing boat with two seats and a pair of oars. No wind needed: hold W to row.',
    knarr: 'The broad, deep trading ship: four seats, a square sail and a hold full of casks and chests.',
    longship: 'Ten seats, a dragon’s head on the prow and a tail at the stern, a red-and-white striped sail, oars out and a row of shields along each side. The fastest ship on the sea.',
  },
  beingsTitle: 'The Norsemen',
  beingsLede: 'Warriors and shieldmaidens live in the longhouses and keep the gates of the ring fortresses. They leave you in peace – and fight anything hostile that comes near. Give one hacksilver and they may follow you. Raiders and berserkers are another matter.',
  kinds: { hostile: 'Hostile', neutral: 'Neutral', passive: 'Peaceful', companion: 'Can be hired' },
  whereLabel: 'Where',
  beings: {
    viking_warrior: ['Longhouses, ring fortresses, and the taiga and snowy lands by day.', 'A spectacle helm, a braided red beard, a bearded axe and a red-and-white shield that turns aside blows from the front. Give him hacksilver to hire him: he follows you, sits when told to and fights at your side.'],
    shieldmaiden: ['Longhouses, ring fortresses, and the taiga and snowy lands by day.', 'A long blond plait, a spear and a blue swirl shield. Hire her with hacksilver, like the warriors.'],
    viking_jarl: ['The great hall of a ring fortress.', 'The lord of the fortress, in a gilt helmet with a boar on its crest and a red cloak, with an Ulfberht sword and the raven shield. Hurt him, and he rallies his people: every warrior and shieldmaiden nearby gets faster and stronger.'],
    viking_raider: ['Beaches at night, and off the longships that come raiding.', 'Mail shirt, a black-and-red shield and an axe. Raiders go after you, the villagers – and the Vikings at home.'],
    berserker: ['The taiga and snowy lands at night; with the raiders.', 'Big, fast and bare-chested under a bear’s pelt, with a two-handed Dane axe and no shield. Hurt him, and he howls and goes into a rage.'],
    draugr: ['Burial mounds, and the taiga and snowy lands at night.', 'An undead warrior in rusty mail, its eyes glowing cold blue. Its touch chills you to the bone (slowness). Does not burn in the sun.'],
    raven: ['The taiga, snowy lands and forests.', 'One of Odin’s ravens. Feed it rotten flesh to tame it: it follows you, sits when told to, and croaks a warning when something hostile comes near. Sneak and use it with an empty hand, and it rides on your shoulder.'],
  },
  placesTitle: 'Places',
  places: [
    ['Longhouses', 'Farmsteads in the plains and taiga: wattle-and-daub walls on a frame of logs, a thatched roof with crossed gable boards, a hearth, benches, a chest and shields on the walls. A warrior and a shieldmaiden live there. The Longhouse Kit builds one in front of you, its door towards you.'],
    ['Ring fortresses', 'Built like Trelleborg: a round earth rampart with a palisade and four gates, two roads crossing at a runestone, and a longhouse in each quarter – one of them the Jarl’s hall, with his chest. Rare.'],
    ['Burial mounds', 'Grassy mounds with a stone chamber inside, its way in from the south. The grave goods are in the chest – and the draugr guard them.'],
    ['Raids', 'On a night by the sea, a longship may come ashore near you with three raiders and a berserker. Beat them, and the longship is yours: sneak and hit it to pick it up.'],
  ],
  gearTitle: 'Gear',
  gearLede: 'Everything can be crafted. The Jarl, the burial mounds and the raiders have the best of it.',
  gear: [
    ['Round shields', 'Painted limewood with an iron boss: plain, red and white, swirl, raven, green cross and the raiders’ black and red. Java: hold it up (use it) to block, like a vanilla shield. Bedrock: carry it in either hand and sneak – blows from the front are blocked, and the shield wears a little. Craft a plain one (planks, leather and iron), then paint it with dyes.'],
    ['Axes and swords', 'The Bearded Axe, the two-handed Dane Axe (slow, but it hits like a falling tree), the quick Seax, the Spear, and the Ulfberht Sword – better than diamond.'],
    ['Helmets', 'The Viking Helmet, a spectacle helm with a nose guard (no horns: real Vikings never wore them), the Jarl’s gilt helmet with a boar on its crest, and the berserker’s Bear Pelt.'],
    ['Banners', 'The Raven Banner, the Dragon Banner and the Sun Banner, each on a pole that flaps in the wind.'],
    ['Mead and hacksilver', 'Mead (honey and wheat) heals you a little and makes you strong – and a little dizzy. Hacksilver hires warriors and shieldmaidens.'],
    ['Building blocks', 'Thatch, wattle and daub, carved planks and runestones, and painted shields to hang on your walls (craft one from a shield).'],
  ],
  itemsTitle: 'All the items',
  itemsLede: 'Axes, swords, shields, helmets, ships, banners, mead, hacksilver, the Longhouse Kit and the blocks.',
  footerSource: (src, issues) => `Vikings is free and open source. ${src('Source code on GitHub')} · ${issues('Report a problem')}`,
  footerLegal: 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. Not affiliated with any film, series or game about Vikings either – all ships, people and gear are our own.',
};

const da = {
  allMods: 'Alle vores mods',
  name: 'Vikinger',
  title: 'Vikinger – tilføjelse og mod til Minecraft',
  description: 'Vikinger til Minecraft Bedrock og Java Edition: sejl et langskib med drage i stævnen, parér slag med et malet rundskjold, sving en skægøkse, hyr krigere og skjoldmøer, slå plyndrere og bersærker tilbage, plyndr draugrenes gravhøje og find jarlen i hans ringborg. Gratis download.',
  tagline: 'Hejs det stribede sejl! Ro en færing, handl i en knarr eller sejl et langskib med drage i stævnen, bær et malet rundskjold, der virkelig parerer, hyr krigere og skjoldmøer for hugsølv, og hold stand, når plyndrerne går i land.',
  download: 'iPad, telefon, konsol & Windows: Bedrock',
  downloadJava: 'Mac & pc: Java Edition',
  which: '<b>Hvilken skal jeg bruge?</b> Spiller du på <b>iPad</b>, iPhone, Android, Xbox, PlayStation, Switch eller Minecraft til Windows? Så er det <b>Bedrock Edition</b> – tag den første download. Spiller du på en computer med Minecraft <b>Java Edition</b>-launcheren (Mac, Windows eller Linux)? Så tag Java-downloaden. I tvivl? Hvis Minecraft er købt i App Store eller Google Play, er det Bedrock.',
  bedrockTitle: 'Installér på iPad, telefon, konsol eller Windows (Bedrock)',
  javaTitle: 'Installér på Mac eller pc (Java Edition)',
  steps: (link) => [
    `<strong>Download</strong> ${link} på din Windows-pc, Android-telefon eller -tablet, iPhone eller iPad.`,
    '<strong>Åbn filen.</strong> Minecraft starter og importerer begge pakker.',
    '<strong>Opret eller redigér en verden.</strong> Slå <em>Vikings</em> til under <em>Adfærdspakker</em>. Ressourcepakken kommer automatisk med.',
    '<strong>Sæt sejl</strong> – lav et skib og sæt det på vandet – eller find et langhus på sletterne og i taigaen.',
  ],
  javaSteps: (jar, fabric, api, gecko) => [
    `<strong>Installér</strong> ${fabric} til Minecraft 26.3.`,
    `<strong>Download</strong> ${jar} samt ${api} og ${gecko}.`,
    '<strong>Læg alle tre filer</strong> i din <em>mods</em>-mappe, og start Minecraft med Fabric-profilen.',
    '<strong>Sæt sejl</strong>, eller find det hele under fanen <em>Vikinger</em> i kreativ tilstand.',
  ],
  serverNote: (bp, rp) => `Kører du en server? Brug den separate ${bp('adfærdspakke')} og ${rp('ressourcepakke')}. Xbox, PlayStation og Switch kan ikke importere tilføjelser fra filer, men du kan deltage i en verden eller Realm, der har tilføjelsen.`,
  upgradeTitle: 'Opdatering til en ny version',
  upgradeSteps: [
    '<strong>Hent den nye version</strong>, og åbn filen. En nyere version erstatter den, du har, og dine verdener bruger den, næste gang du åbner dem.',
    '<strong>Kører den gamle version stadig?</strong> (eller siger Minecraft, at den allerede er installeret): Gå til <em>Indstillinger → Lagerplads</em>, slet Vikings under både <em>Ressourcepakker</em> og <em>Adfærdspakker</em>, og åbn så den nye fil igen.',
    '<strong>Tjek verdenen:</strong> Sørg for, at Vikings er slået til under <em>Adfærdspakker</em> og <em>Ressourcepakker</em>, når du redigerer verdenen. En verden, du har importeret eller hentet, kan have sin egen gamle kopi med: Slå den fra dér, gem, og slå den nye til.',
  ],
  upgradeServer: 'På en server skal du erstatte tilføjelsens mapper i <em>behavior_packs</em> og <em>resource_packs</em> med de nye og genstarte den.',
  upgradeJava: 'Slet den gamle Vikings-jar fra din <em>mods</em>-mappe, og læg den nye i stedet. Hav kun én version i mappen. Kræver den nye version en nyere Fabric API eller GeckoLib, så opdatér dem også.',
  allVersions: 'Alle versioner',
  latestVersion: 'Nyeste version',
  released: 'udgivet',
  install: 'Installér',
  shipsTitle: 'Skibene',
  shipsLede: 'Lav et skib, og brug det på vandet. Den første plads er ved styreåren: W sætter mere sejl, S tager sejl ind, A og D styrer. Et skib sejler hurtigst med vinden ind agten for tværs og langsomt op mod den – vinden drejer rundt om kompasset over nogle dage. Snig og slå på et skib (når ingen er om bord) for at samle det op.',
  ships: {
    faering: 'En lille robåd med to pladser og et par årer. Ingen vind nødvendig: hold W for at ro.',
    knarr: 'Det brede, dybe handelsskib: fire pladser, et råsejl og et lastrum fuldt af tønder og kister.',
    longship: 'Ti pladser, et dragehoved i stævnen og en hale agter, et rød- og hvidstribet sejl, årerne ude og en række skjolde langs hver side. Det hurtigste skib på havet.',
  },
  beingsTitle: 'Nordboerne',
  beingsLede: 'Krigere og skjoldmøer bor i langhusene og vogter ringborgenes porte. De lader dig være i fred – og slås mod alt fjendtligt, der kommer nær. Giv en af dem hugsølv, så følger de dig måske. Plyndrere og bersærker er en anden sag.',
  kinds: { hostile: 'Fjendtlig', neutral: 'Neutral', passive: 'Fredelig', companion: 'Kan hyres' },
  whereLabel: 'Hvor',
  beings: {
    viking_warrior: ['Langhuse, ringborge og taigaen og de snedækkede egne om dagen.', 'Brillehjelm, flettet rødt skæg, en skægøkse og et rødt og hvidt skjold, der parerer slag forfra. Giv ham hugsølv for at hyre ham: han følger dig, sætter sig på kommando og kæmper ved din side.'],
    shieldmaiden: ['Langhuse, ringborge og taigaen og de snedækkede egne om dagen.', 'En lang lys fletning, et spyd og et blåt hvirvelskjold. Hyr hende for hugsølv, ligesom krigerne.'],
    viking_jarl: ['Hallen i en ringborg.', 'Borgens herre, i forgyldt hjelm med en orne på kammen og rød kappe, med et Ulfberht-sværd og ravneskjoldet. Sår du ham, samler han sine folk: alle krigere og skjoldmøer i nærheden bliver hurtigere og stærkere.'],
    viking_raider: ['Strande om natten, og fra langskibene, der kommer på plyndringstogt.', 'Brynje, et sort og rødt skjold og en økse. Plyndrere går efter dig, landsbyboerne – og vikingerne derhjemme.'],
    berserker: ['Taigaen og de snedækkede egne om natten; sammen med plyndrerne.', 'Stor, hurtig og bar overkrop under et bjørneskind, med en tohånds daneøkse og intet skjold. Sår du ham, hyler han og går amok.'],
    draugr: ['Gravhøje, og taigaen og de snedækkede egne om natten.', 'En udød kriger i rusten brynje med øjne, der gløder koldt blåt. Dens berøring fryser dig ind til benet (langsomhed). Brænder ikke i solen.'],
    raven: ['Taigaen, de snedækkede egne og skovene.', 'En af Odins ravne. Giv den råddent kød for at tæmme den: den følger dig, sætter sig på kommando og skræpper en advarsel, når noget fjendtligt kommer nær. Snig og brug den med tom hånd, så sidder den på din skulder.'],
  },
  placesTitle: 'Steder',
  places: [
    ['Langhuse', 'Gårde på sletterne og i taigaen: lerklinede vægge på en ramme af stammer, stråtag med krydsede gavlbrædder, et ildsted, bænke, en kiste og skjolde på væggene. En kriger og en skjoldmø bor der. Langhussættet bygger et foran dig med døren mod dig.'],
    ['Ringborge', 'Bygget som Trelleborg: en rund jordvold med palisade og fire porte, to veje, der krydser ved en runesten, og et langhus i hver fjerdedel – det ene er jarlens hal med hans kiste. Sjældne.'],
    ['Gravhøje', 'Græsklædte høje med et stenkammer indeni og indgangen fra syd. Gravgaverne ligger i kisten – og draugrene vogter dem.'],
    ['Plyndringstogter', 'En nat ved havet kan et langskib gå i land nær dig med tre plyndrere og en bersærk. Slå dem, så er langskibet dit: snig og slå på det for at samle det op.'],
  ],
  gearTitle: 'Udstyr',
  gearLede: 'Alt kan laves på et arbejdsbord. Jarlen, gravhøjene og plyndrerne har det bedste.',
  gear: [
    ['Rundskjolde', 'Malet lindetræ med en jernbule: almindeligt, rødt og hvidt, hvirvel, ravn, grønt kors og plyndrernes sorte og røde. Java: hold det op (brug det) for at parere, som et almindeligt skjold. Bedrock: bær det i en af hænderne og snig – slag forfra pareres, og skjoldet slides lidt. Lav et almindeligt (planker, læder og jern), og mal det så med farvestof.'],
    ['Økser og sværd', 'Skægøksen, den tohånds daneøkse (langsom, men den rammer som et faldende træ), den hurtige saks, spyddet og Ulfberht-sværdet – bedre end diamant.'],
    ['Hjelme', 'Vikingehjelmen, en brillehjelm med næseskærm (ingen horn: rigtige vikinger bar aldrig horn), jarlens forgyldte hjelm med en orne på kammen og bersærkens bjørneskind.'],
    ['Bannere', 'Ravnebanneret, dragebanneret og solbanneret, hver på en stang, der blafrer i vinden.'],
    ['Mjød og hugsølv', 'Mjød (honning og hvede) heler dig lidt og gør dig stærk – og lidt svimmel. Hugsølv hyrer krigere og skjoldmøer.'],
    ['Byggeblokke', 'Stråtag, lerklinet flet, udskårne planker og runesten, og malede skjolde at hænge på væggen (lav et af et skjold).'],
  ],
  itemsTitle: 'Alle tingene',
  itemsLede: 'Økser, sværd, skjolde, hjelme, skibe, bannere, mjød, hugsølv, langhussættet og blokkene.',
  footerSource: (src, issues) => `Vikinger er gratis og open source. ${src('Kildekode på GitHub')} · ${issues('Meld et problem')}`,
  footerLegal: 'Ikke et officielt Minecraft-produkt. Ikke godkendt af eller tilknyttet Mojang eller Microsoft. Heller ikke tilknyttet nogen film, serie eller spil om vikinger – alle skibe, folk og alt udstyr er vores egne.',
};

export const STRINGS = { en, da };
