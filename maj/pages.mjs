// Fabrique une petite page par affiche (site/m/tou-ang.html) : c'est elle qu'on partage.
// WhatsApp, Facebook, etc. y lisent le nom du match, puis elle ouvre l'appli sur la bonne affiche. Jamais de score.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const auj = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const e = t => t.replace(/[&<>"']/g, x => `&#${x.charCodeAt()};`);
async function pages(dossier, d) {
  const S = new URL('../site/' + dossier, import.meta.url), URL_APPLI = 'https://side.hoopdiary.net/' + dossier;
  const { matchs } = JSON.parse(await readFile(new URL('data.json', S), 'utf8'));
  const c = (await readFile(new URL('index.html', S), 'utf8')).match(/const C=\{.*?\};/s)[0];
  const nom = Object.fromEntries([...c.matchAll(/([A-Z]{3}):\[(['"])(.*?)\2/g)].map(x => [x[1], x[3]])), par = new Map();
  for (const m of matchs) { const k = `${m.a}-${m.b}`.toLowerCase(), o = par.get(k); if (!o || o.d < auj) par.set(k, m); }
  await mkdir(new URL('m/', S), { recursive: true });
  for (const [k, m] of par) {
    const j = new Date(m.d + 'T12:00:00Z').toLocaleDateString('fr-FR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
    const t = e(`${nom[m.a] || m.a} - ${nom[m.b] || m.b}, ${j} à ${m.h.replace(':', 'h')}`);
    await writeFile(new URL(`m/${k}.html`, S), `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t}</title><meta name="description" content="${d}"><meta name="robots" content="noindex"><meta property="og:type" content="website"><meta property="og:site_name" content="Hoop Side"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${URL_APPLI}m/${k}.html"><meta property="og:image" content="${URL_APPLI}partage.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><script>location.replace('../#match-${k}')</script></head><body><p><a href="../#match-${k}">${t}</a></p></body></html>`);
  }
  console.log(par.size + ' pages de partage' + (dossier && ' (' + dossier + ')') + '.');
}
await pages('', 'Le match de Nationale 1 masculine en vidéo, avec les stats en direct.');
// la LF2 est en bêta : un souci chez elle ne doit jamais empêcher la NM1 d'être publiée
try { await pages('lf2/', 'Le match de Ligue Féminine 2 en vidéo, avec les stats en direct.'); } catch (x) { console.log('::warning::Pages de partage LF2 : ' + x.message); }
