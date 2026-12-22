// Met à jour site/data.json depuis la FFBB, et depuis YouTube si la clé YT_KEY existe.
import { readFile, writeFile } from 'node:fs/promises';
import { lireMatchs, lireClassement, verifier } from './lire.mjs';
const F = new URL('../site/data.json', import.meta.url), FFBB = process.env.FFBB_URL || 'https://nm1.ffbb.com/saison-reguliere/', KEY = process.env.YT_KEY || '';
const YT = process.env.YT_API || 'https://www.googleapis.com/youtube/v3/', OE = process.env.OE_URL || 'https://www.youtube.com/oembed';
const CHAINES = {ANG:'@etoileangersbasket',BER:'@abbrcotedopalesud',BES:'@bskesport25',BOR:'@bordeauxmetropolebasketjsa3839',BOU:'@BCOBasketball',CHL:'@VCBofficiel',CHM:'@etoiledecharleville-mezieres',CHR:'@vivapplive',LAV:'@uslavalbasket',LOO:'@asloon-plage59279',LOR:'@CepLorientBasket',LSV:'@LSVBTV',LYO:'@lyonsobasket9593',MUL:'@mulhousemustangs',ORC:'@Basket-Club-Orchies',REN:'@unionrennesbasket6684',SAL:'PLSCfcsYMSEnMtZ8t0mJv0mXcnR3FhVbbR',SCA:'@scabb_tv',STV:'@saint-vallierbasketdrome4687',TAR:'@uniontarbeslourdesbasket1282',TOU:'@toulousebasketballclub',TRS:'@ToursMétropoleBasket',VDS:'@valdeseinebasketvaldeseine6958'};
const lire = async u => { const r = await fetch(u, { headers: { 'user-agent': 'DirectsNM1/1.0 (agrégateur de matchs NM1)'.normalize('NFD').replace(/[^\x20-\x7e]/g, '') }, signal: AbortSignal.timeout(40000) }); if (!r.ok) throw Error(u.split('?')[0] + ' : réponse ' + r.status); return r; };
const paris = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return { d: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const now = process.env.NOW ? new Date(process.env.NOW) : new Date(), auj = paris(now).d;
let vieux = null; try { vieux = JSON.parse(await readFile(F, 'utf8')); } catch {}
const saison = +auj.slice(5, 7) >= 8 ? +auj.slice(0, 4) : +auj.slice(0, 4) - 1;
const { matchs, inconnus } = lireMatchs(await (await lire(FFBB + 'calendrier')).text(), saison);
const classement = lireClassement(await (await lire(FFBB + 'classement')).text());
const neuf = { saison, matchs, classement };
if (inconnus.length) console.log('::warning::Club inconnu, identifiant FFBB ' + inconnus.join(', '));
const pb = verifier(neuf, vieux);
if (pb.length) { console.log('::error::Mise à jour refusée, les anciennes données sont gardées : ' + pb.join(' ; ')); process.exit(1); }
const cle = m => m.j + m.p + m.a + m.b, av = new Map((vieux?.matchs || []).map(m => [cle(m), m]));
// un lien trouvé auparavant n'est pas perdu si la fédération ne le donne pas
for (const m of matchs) { const o = av.get(cle(m)); if (!m.v && o?.v && o.d == m.d) m.v = o.v; if (o?.v == m.v && o?.n) m.n = 1; }
const jours = n => paris(new Date(+now + n * 864e5)).d;
if (KEY) {
  const api = async (r, q) => (await lire(YT + r + '?' + new URLSearchParams({ ...q, key: KEY }))).json();
  const vus = new Map();
  for (const m of matchs.filter(m => !m.v && CHAINES[m.a] && m.d >= jours(-10) && m.d <= jours(7))) try {
    if (!vus.has(m.a)) {
      const c = CHAINES[m.a], pl = c[0] == '@' ? (await api('channels', { part: 'contentDetails', forHandle: c })).items?.[0]?.contentDetails.relatedPlaylists.uploads : c;
      const ids = pl ? (await api('playlistItems', { part: 'contentDetails', playlistId: pl, maxResults: 50 })).items.map(i => i.contentDetails.videoId) : [];
      vus.set(m.a, ids.length ? (await api('videos', { part: 'liveStreamingDetails,snippet', id: ids.join(',') })).items : []);
    }
    const [h, mn] = m.h.split(':'), t0 = +h * 60 + +mn;
    const ok = vus.get(m.a).map(v => { const l = v.liveStreamingDetails, t = l && (l.scheduledStartTime || l.actualStartTime); if (!t) return null; const p = paris(new Date(t)); return p.d == m.d && Math.abs(p.min - t0) <= 90 ? { id: v.id, e: Math.abs(p.min - t0) } : null; }).filter(Boolean).sort((x, y) => x.e - y.e);
    if (ok[0]) { m.v = ok[0].id; console.log('Direct trouvé', m.a, m.b, m.v); }
  } catch (e) { console.log('::warning::YouTube, ' + m.a + ' : ' + String(e.message).replaceAll(KEY, '***')); vus.set(m.a, []); }
}
// r = 1 : la vidéo a été retirée ou passée en privé après le match (Tours le fait à chaque fois)
if (KEY) try {
  const finis = matchs.filter(m => m.v && m.d <= auj), la = new Set();
  for (let i = 0; i < finis.length; i += 50) for (const v of (await (await lire(YT + 'videos?' + new URLSearchParams({ part: 'status', id: finis.slice(i, i + 50).map(m => m.v).join(','), maxResults: 50, key: KEY }))).json()).items) la.add(v.id);
  const absents = finis.filter(m => !la.has(m.v));
  if (absents.length <= Math.max(5, finis.length / 3)) for (const m of absents) { m.v = ''; delete m.n; m.r = 1; }
  else console.log('::warning::YouTube, trop de vidéos absentes, contrôle ignoré');
} catch (e) { console.log('::warning::YouTube, contrôle des vidéos : ' + String(e.message).replaceAll(KEY, '***')); }
// n = 1 : le club bloque l'affichage de sa vidéo hors de YouTube
for (const m of matchs.filter(m => m.v && av.get(cle(m))?.v != m.v)) try { const r = await fetch(OE + '?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + m.v), { signal: AbortSignal.timeout(15000) }); if (r.status == 401) m.n = 1; } catch {}
const { maj, ...reste } = vieux || {};
if (JSON.stringify(reste) == JSON.stringify(neuf)) console.log('Rien de nouveau.');
else { await writeFile(F, JSON.stringify({ maj: now.toISOString(), ...neuf })); console.log(`Mis à jour : ${matchs.length} matchs, ${matchs.filter(m => m.s).length} scores, ${matchs.filter(m => m.v).length} vidéos.`); }
