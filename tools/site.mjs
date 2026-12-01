// Builds the GitHub Pages site into build/site/.
// The latest release is looked up in the browser (GitHub API), with the version
// from package.json as the fallback, so the page stays current between deploys.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { build } from './build.mjs';
import { render, sheet } from './render.mjs';
import { items } from '../src/items.mjs';
import { blockName, itemName, LANGUAGES, NAMES, STRINGS } from '../src/i18n.mjs';
import { FLAGS, SHIPS } from '../src/vessels.mjs';
import { MONSTERS } from '../src/creatures/monsters.mjs';
import { buildHats } from './build.mjs';
import { blocks, TEXTURES } from '../src/blocks.mjs';
import { SHIELDS, shieldPicture } from '../src/shields.mjs';
import { FILE_NAME as F } from '../src/lib/constants.mjs';

const OUT = 'build/site';
const RP = 'build/resource_pack';
const repo = process.env.GITHUB_REPOSITORY ?? process.env.SITE_REPO ?? 'ulfendk/minecraft-vikings';
const [owner, name] = repo.split('/');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function upscale(buf, k) {
  const src = PNG.sync.read(buf);
  const out = new PNG({ width: src.width * k, height: src.height * k });
  for (let y = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++) {
      const s = ((Math.floor(y / k) * src.width) + Math.floor(x / k)) * 4;
      out.data.set(src.data.subarray(s, s + 4), (y * out.width + x) * 4);
    }
  return PNG.sync.write(out);
}

const { creatures, models, version } = await build({ quiet: true });

/** Screen pixels per model pixel so a being fits its picture: `max` for small folk, smaller for giants and serpents. */
function fit(id, max, room) {
  const { min, max: hi } = models[id].geo.bounds;
  const extent = Math.max(hi[1] - Math.min(0, min[1]), (hi[2] - min[2]) * 0.6, (hi[0] - min[0]) * 0.8);
  return Math.min(max, room / extent);
}
await mkdir(join(OUT, 'img', 'beings'), { recursive: true });
await mkdir(join(OUT, 'img', 'items'), { recursive: true });

// Every being at the same scale, standing on the ground, plus the ships, the shields, the helmets and the banners.
for (const m of creatures) {
  const { geo, texture } = models[m.id];
  await writeFile(join(OUT, 'img', 'beings', `${m.id}.png`), render(geo.geometry, texture, { yaw: 35, size: 320, scale: fit(m.id, 7, 230), floor: true }));
}
await mkdir(join(OUT, 'img', 'ships'), { recursive: true });
for (const s of SHIPS) await writeFile(join(OUT, 'img', 'ships', `${s.id}.png`), render(models[s.id].geo.geometry, models[s.id].texture, { yaw: 130, pitch: 18, size: 480 }));
await writeFile(join(OUT, 'img', 'flags.png'), sheet(FLAGS.map((f) => render(models[f.id].geo.geometry, models[f.id].texture, { yaw: 60, pitch: 10, size: 240 })), { cols: 3, cell: 240 }));
await writeFile(join(OUT, 'img', 'shields.png'), sheet(SHIELDS.map((s) => upscale(shieldPicture(s.design, { size: 32 }), 4)), { cols: SHIELDS.length, cell: 128 }));
await writeFile(join(OUT, 'img', 'helmets.png'), sheet(Object.values(buildHats()).map((h) => render(h.geo.geometry, h.texture, { yaw: 35, pitch: 20, size: 200 })), { cols: 3, cell: 200 }));
for (const b of blocks) await writeFile(join(OUT, 'img', 'items', `${b.id}.png`), upscale(TEXTURES[b.tex], 4));
// All of them side by side, for the README.
const lineupCell = 240;
await writeFile(join(OUT, 'img', 'lineup.png'), sheet(creatures.map((m) => render(models[m.id].geo.geometry, models[m.id].texture, { yaw: 35, size: lineupCell, scale: fit(m.id, 4.2, 190), floor: true })), { cols: 7, cell: lineupCell, background: [22, 38, 62, 255] }));
await writeFile(join(OUT, 'img', 'chariot.png'), render(models.goat_chariot.geo.geometry, models.goat_chariot.texture, { yaw: 140, pitch: 18, size: 400 }));
for (const item of items) await writeFile(join(OUT, 'img', 'items', `${item.id}.png`), upscale(item.icon, 4));
await copyFile(join(RP, 'pack_icon.png'), join(OUT, 'img', 'icon.png'));
await copyFile(join(RP, 'pack_icon.png'), join(OUT, 'favicon.png'));

const releases = `https://github.com/${repo}/releases`;
const dl = (file) => `${releases}/latest/download/${file}`;

const ROOT_URL = `https://${owner}.github.io/${name}/`;
// The index of all our mods, which every mod's site links back to.
const INDEX_URL = `https://${owner}.github.io/minecraft-index/`;

/** Builds the page for one language. Pages for other languages live in a subfolder. */
function page(lang) {
  const L = LANGUAGES[lang];
  const t = STRINGS[lang];
  const up = L.dir ? '../' : '';
  const link = (href) => (text) => `<a href="${href}">${esc(text)}</a>`;
  const home = `${INDEX_URL}${L.dir ? L.dir + '/' : ''}`;
  const names = NAMES[L.locale];

  const isMythic = (m) => m.god || MONSTERS.includes(m);
  const beingCard = (m) => {
    const kind = m.god ? 'god' : m.wild === 'hostile' ? 'bound' : m.shoulder ? 'tame' : m.kind;
    const [where, what] = t.beings[m.id];
    return `
      <article class="card ${m.id}">
        <div class="portrait"><img src="${up}img/beings/${m.id}.png" alt="${esc(names[m.id])}" loading="lazy" width="320" height="320"></div>
        <div class="card-body">
          <h3>${esc(names[m.id])} <span class="kind ${kind}">${esc(t.kinds[kind])}</span></h3>
          <p>${esc(what)}</p>
          <p class="meta"><b>${esc(t.whereLabel)}:</b> ${esc(where)}</p>
        </div>
      </article>`;
  };
  const beingHtml = creatures.filter((m) => !isMythic(m)).map(beingCard).join('');
  const mythicHtml = creatures.filter(isMythic).map(beingCard).join('');

  const shipHtml = SHIPS.map((sh) => `
      <article class="card">
        <div class="ship"><img src="${up}img/ships/${sh.id}.png" alt="${esc(names[sh.id])}" loading="lazy" width="480" height="480"></div>
        <div class="card-body"><h3>${esc(names[sh.id])}</h3><p>${esc(t.ships[sh.id])}</p></div>
      </article>`).join('');

  const itemHtml = [
    ...items.filter((i) => !i.hidden).map((i) => [i.id, itemName(L.locale, i)]),
    ...blocks.map((b) => [b.id, blockName(L.locale, b)]),
  ].map(([id, n]) => `
        <li><img src="${up}img/items/${id}.png" alt="" width="48" height="48"><span>${esc(n)}</span></li>`).join('');

  const switcher = Object.entries(LANGUAGES)
    .filter(([code]) => code !== lang)
    .map(([code, other]) => `<a class="lang" href="${up}${other.dir ? other.dir + '/' : ''}" hreflang="${other.htmlLang}" lang="${other.htmlLang}">${esc(other.label)}</a>`)
    .join('');
  const alternates = Object.values(LANGUAGES)
    .map((other) => `<link rel="alternate" hreflang="${other.htmlLang}" href="${ROOT_URL}${other.dir ? other.dir + '/' : ''}">`)
    .join('\n');

const html = `<!doctype html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.description)}">
${alternates}
<link rel="icon" href="${up}favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500&display=swap" rel="stylesheet">
<style>
:root {
  --bg: #f0eee8; --surface: #ffffff; --ink: #1a1a22; --muted: #5e5a58; --line: #ddd6cc;
  --accent: #a8161c; --accent-ink: #fff; --accent-2: #24508a; --chip: #ebe4da; --hero-from: #16263e; --hero-to: #7a2a1e;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #0e1016; --surface: #181b24; --ink: #ece8e0; --muted: #a8a29a; --line: #2e2c30;
    --accent: #e8b830; --accent-ink: #1a1008; --accent-2: #ff6a5a; --chip: #26242a; --hero-from: #0a1424; --hero-to: #5a1e16;
  }
}
:root[data-theme="dark"] {
  --bg: #0e1016; --surface: #181b24; --ink: #ece8e0; --muted: #a8a29a; --line: #2e2c30;
  --accent: #e8b830; --accent-ink: #1a1008; --accent-2: #ff6a5a; --chip: #26242a; --hero-from: #0a1424; --hero-to: #5a1e16;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
img { image-rendering: pixelated; max-width: 100%; }
a { color: var(--accent); }
h1, h2, h3 { font-family: "Pixelify Sans", system-ui, sans-serif; font-weight: 500; line-height: 1.15; letter-spacing: .01em; }
.wrap { max-width: 1100px; margin: 0 auto; padding: 0 16px; }
header.hero { color: #fff8ec; background: linear-gradient(180deg, var(--hero-from), var(--hero-to)); padding: 48px 0 56px; }
.hero .wrap { display: grid; grid-template-columns: auto 1fr; gap: 32px; align-items: center; }
.hero img.icon { width: 160px; height: 160px; border-radius: 12px; box-shadow: 0 8px 30px rgb(0 0 0 / .35); }
.hero h1 { font-size: clamp(2.2rem, 6vw, 3.6rem); margin: 0 0 8px; }
.hero p { margin: 0 0 20px; font-size: 1.15rem; max-width: 52ch; color: #dfe3f7; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border-radius: 10px; font-weight: 700; text-decoration: none; background: #ffd36b; color: #2b1d0e; box-shadow: 0 3px 0 #b8862c; }
.btn:hover { transform: translateY(-1px); }
.btn.ghost { background: transparent; color: #fff3df; box-shadow: inset 0 0 0 2px rgb(255 243 223 / .6); }
.version { font-size: .95rem; color: #dfe3f7; }
.which { margin: 16px 0 6px; background: rgb(0 0 0 / .22); border: 1px solid rgb(255 243 223 / .35); border-radius: 10px; padding: 10px 14px; max-width: 62ch; font-size: .95rem; color: #fff3df; }
.which b { color: #fff; }
.hero .langs { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: -28px; margin-bottom: 8px; }
.hero .langs a { color: #fff3df; font-weight: 600; text-decoration: none; padding: 4px 12px; border-radius: 999px; box-shadow: inset 0 0 0 1.5px rgb(255 243 223 / .55); font-size: .9rem; }
.hero .langs a:hover { background: rgb(255 255 255 / .12); }
.version strong { color: #fff; }
main section { padding: 48px 0 8px; }
h2 { font-size: 2rem; margin: 0 0 8px; }
.lede { color: var(--muted); margin: 0 0 24px; max-width: 70ch; }
.steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; padding: 0; list-style: none; counter-reset: s; }
.steps li { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 16px 16px 56px; position: relative; }
.steps li::before { counter-increment: s; content: counter(s); position: absolute; left: 16px; top: 14px; width: 28px; height: 28px; border-radius: 50%; background: var(--accent); color: var(--accent-ink); display: grid; place-items: center; font-weight: 700; }
.note { color: var(--muted); font-size: .92rem; }
h3.edition { margin: 18px 0 10px; font: 700 1.15rem/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
.portrait { aspect-ratio: 1; display: grid; place-items: center; }
/* Each being in its own place: sky above, sand below. */
.portrait { background: linear-gradient(180deg, #6a9ac8 0, #c8dcec 70%, #5a7a3a 70%); }
.draugr .portrait, .berserker .portrait { background: linear-gradient(180deg, #0a1430 0, #2a3a6a 70%, #d8e0ea 70%); }
.viking_raider .portrait { background: linear-gradient(180deg, #1a2a4a 0, #4a5a8a 70%, #d8c890 70%); }
.raven .portrait { background: linear-gradient(180deg, #2a5a4a 0, #8ab0a0 70%, #3a5a3a 70%); }
.odin .portrait, .thor .portrait, .idun .portrait { background: linear-gradient(180deg, #d8b860 0, #f4e4b0 70%, #6a8a3a 70%); }
.frost_giant .portrait, .fenrir .portrait { background: linear-gradient(180deg, #2a3a5a 0, #8aa0c0 70%, #e8f0f8 70%); }
.fire_giant .portrait { background: linear-gradient(180deg, #2a0a0a 0, #8a2a10 70%, #5a2018 70%); }
.jormungandr .portrait { background: linear-gradient(180deg, #4a7aa8 0, #8ab8d8 40%, #1a4a6a 40%); }
.ship { background: linear-gradient(180deg, #5a9ad8 0, #bcdcf0 62%, #2a5a8a 62%); }
.ship img { width: 100%; height: auto; display: block; }
.kind { font: 600 .75rem/1 system-ui, sans-serif; padding: 3px 8px; border-radius: 999px; vertical-align: middle; background: var(--chip); color: var(--muted); }
.kind.hostile { background: #c0392b; color: #fff; }
.kind.companion, .kind.tame { background: #2f9a5a; color: #fff; }
.kind.god { background: #c8962a; color: #fff; }
.kind.bound { background: #7a2a8a; color: #fff; }
.showcase { display: block; margin: 0 auto 16px; max-width: 720px; width: 100%; height: auto; }
.card .meta { color: var(--muted); font-size: .95rem; }
.card .drop { display: flex; align-items: center; gap: 8px; margin-bottom: 0; }
.portrait img { width: 100%; height: auto; }
.card-body { padding: 14px 16px 16px; }
.card h3 { margin: 0; font: 700 1.3rem/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
.card p { margin: 0 0 10px; }
.features { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
.feature { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 18px; }
.feature h3 { margin: 0 0 6px; font: 700 1.1rem/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; }
.feature p { margin: 0; color: var(--muted); }
.items { display: flex; flex-wrap: wrap; gap: 12px; list-style: none; padding: 0; }
.items li { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 8px 14px 8px 8px; }
footer { margin-top: 56px; padding: 28px 0 40px; border-top: 1px solid var(--line); color: var(--muted); font-size: .9rem; }
@media (max-width: 640px) {
  .hero .wrap { grid-template-columns: 1fr; text-align: center; justify-items: center; }
  .hero img.icon { width: 112px; height: 112px; }
  .actions { justify-content: center; }
}
.reload { display: inline-grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: inherit; box-shadow: inset 0 0 0 1.5px currentColor; cursor: pointer; vertical-align: middle; }
.reload:hover, .reload:focus-visible { background: rgb(255 255 255 / .12); }
.reload svg { width: 16px; height: 16px; }
.langs span, .langs { align-items: center; }
.langs span { display: inline-flex; gap: 8px; }
.langs { gap: 8px; }
</style>
</head>
<body>
<header class="hero">
  <nav class="langs wrap"><a class="home" href="${home}">← ${esc(t.allMods)}</a><span>${switcher}<button class="reload" type="button" aria-label="${lang === 'da' ? 'Genindlæs' : 'Reload'}" title="${lang === 'da' ? 'Genindlæs' : 'Reload'}" onclick="location.replace(location.pathname + '?r=' + Date.now() + location.hash)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg></button></span></nav>
  <div class="wrap">
    <img class="icon" src="${up}img/icon.png" alt="" width="160" height="160">
    <div>
      <h1>${esc(t.name)}</h1>
      <p>${esc(t.tagline)}</p>
      <div class="actions">
        <a class="btn" id="download" href="${dl(`${F}.mcaddon`)}">⬇ ${esc(t.download)}</a>
        <a class="btn" href="${dl(`${F}-fabric.jar`)}">⬇ ${esc(t.downloadJava)}</a>
        <a class="btn ghost" href="${releases}">${esc(t.allVersions)}</a>
      </div>
      <p class="which">${t.which}</p>
      <p class="version" id="version">${esc(t.latestVersion)}: <strong>${esc(version)}</strong></p>
    </div>
  </div>
</header>
<main class="wrap">
  <section id="install">
    <h2>${esc(t.install)}</h2>
    <h3 class="edition">${esc(t.bedrockTitle)}</h3>
    <ol class="steps">
${t.steps(`<a href="${dl(`${F}.mcaddon`)}">${F}.mcaddon</a>`).map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <p class="note">${t.serverNote(link(dl(`${F}_BP.mcpack`)), link(dl(`${F}_RP.mcpack`)))}</p>
    <h3 class="edition">${esc(t.javaTitle)}</h3>
    <ol class="steps">
${t.javaSteps(
    `<a href="${dl(`${F}-fabric.jar`)}">${F}-fabric.jar</a>`,
    '<a href="https://fabricmc.net/use/installer/">Fabric Loader</a>',
    '<a href="https://modrinth.com/mod/fabric-api">Fabric API</a>',
    '<a href="https://modrinth.com/mod/geckolib">GeckoLib</a>',
  ).map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <h3 class="edition">${esc(t.upgradeTitle)}</h3>
    <ol class="steps">
${t.upgradeSteps.map((step) => `      <li>${step}</li>`).join('\n')}
    </ol>
    <p class="note">${t.upgradeServer}</p>
    <p>${t.upgradeJava}</p>
  </section>

  <section id="ships">
    <h2>${esc(t.shipsTitle)}</h2>
    <p class="lede">${esc(t.shipsLede)}</p>
    <div class="grid">${shipHtml}
    </div>
  </section>

  <section id="beings">
    <h2>${esc(t.beingsTitle)}</h2>
    <p class="lede">${esc(t.beingsLede)}</p>
    <div class="grid">${beingHtml}
    </div>
  </section>

  <section id="gods">
    <h2>${esc(t.godsTitle)}</h2>
    <p class="lede">${esc(t.godsLede)}</p>
    <div class="grid">${mythicHtml}
    </div>
  </section>

  <section id="yggdrasil">
    <h2>${esc(t.yggdrasilTitle)}</h2>
    <p class="lede">${esc(t.yggdrasil)}</p>
  </section>

  <section id="places">
    <h2>${esc(t.placesTitle)}</h2>
    <div class="features">
${t.places.map(([title, text]) => `      <div class="feature"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`).join('\n')}
    </div>
  </section>

  <section id="gear">
    <h2>${esc(t.gearTitle)}</h2>
    <p class="lede">${esc(t.gearLede)}</p>
    <img class="showcase" style="max-width:${SHIELDS.length * 128}px" src="${up}img/shields.png" alt="" width="${SHIELDS.length * 128}" height="128" loading="lazy">
    <img class="showcase" style="max-width:600px" src="${up}img/helmets.png" alt="" width="600" height="200" loading="lazy">
    <img class="showcase" style="max-width:720px" src="${up}img/flags.png" alt="" width="720" height="240" loading="lazy">
    <img class="showcase" style="max-width:400px" src="${up}img/chariot.png" alt="${esc(names.goat_chariot)}" width="400" height="400" loading="lazy">
    <div class="features">
${t.gear.map(([title, text]) => `      <div class="feature"><h3>${esc(title)}</h3><p>${esc(text)}</p></div>`).join('\n')}
    </div>
  </section>

  <section id="items">
    <h2>${esc(t.itemsTitle)}</h2>
    <p class="lede">${esc(t.itemsLede)}</p>
    <ul class="items">${itemHtml}
    </ul>
  </section>
</main>
<footer>
  <div class="wrap">
    <p>${t.footerSource(link(`https://github.com/${repo}`), link(`https://github.com/${repo}/issues`))}</p>
    <p>${esc(t.footerLegal)}</p>
    <p>${lang === 'da' ? 'Kan du lide vores mods? Støt os på' : 'Enjoy our mods? Support us on'} ${link('https://github.com/sponsors/ulfendk')('GitHub Sponsors')} · ${link('https://buymeacoffee.com/ulfendk')('Buy Me a Coffee')}</p>
    <p>${link(home)(`← ${t.allMods}`)}</p>
  </div>
</footer>
<script>
// Latest release from GitHub
fetch('https://api.github.com/repos/${owner}/${name}/releases/latest')
  .then((r) => (r.ok ? r.json() : null))
  .then((rel) => {
    if (!rel || !rel.tag_name) return;
    const date = new Date(rel.published_at).toLocaleDateString('${L.dateLocale}', { year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('version').innerHTML = '${t.latestVersion}: <strong>' + rel.tag_name.replace(/^v/, '') + '</strong> · ${t.released} ' + date;
  })
  .catch(() => {});

// Reload when a new release has been published. The site is redeployed with every release
// and writes version.json; compare it with the version this page was built with.
const PAGE_VERSION = '${version}';
let reloading = false;
function checkForUpdate() {
  if (reloading || document.hidden) return;
  fetch('${up}version.json?t=' + Date.now(), { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((v) => {
      if (!v || !v.version || v.version === PAGE_VERSION) return;
      // Reload once per new version: if the cached page is still the old one, don't loop.
      let tried = null;
      try { tried = sessionStorage.getItem('vikings-reloaded-for'); } catch {}
      if (tried === v.version) return;
      try { sessionStorage.setItem('vikings-reloaded-for', v.version); } catch {}
      reloading = true;
      location.reload();
    })
    .catch(() => {});
}
setInterval(checkForUpdate, 10 * 60 * 1000);
checkForUpdate();
document.addEventListener('visibilitychange', checkForUpdate);
</script>
</body>
</html>
`;
  return html;
}

for (const [lang, L] of Object.entries(LANGUAGES)) {
  const dir = join(OUT, L.dir);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), page(lang));
}
await writeFile(join(OUT, '.nojekyll'), '');
await writeFile(join(OUT, 'version.json'), JSON.stringify({ version }) + '\n');
console.log(`Site written to ${OUT}/ (${Object.keys(LANGUAGES).join(' + ')}, repo ${repo})`);
