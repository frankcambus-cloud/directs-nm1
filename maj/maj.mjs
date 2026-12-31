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
for (const p in classement) if (!classement[p]) { classement[p] = vieux?.saison == saison && vieux.classement?.[p] || []; console.log(`::warning::Classement ${p} illisible à la FFBB, le précédent est gardé.`); }
// Horaires confirmés par les clubs. Ne s'applique que si la FFBB affiche encore l'ancien jour et l'ancienne heure.
const HORAIRES = { '18BTOUANG': ['2027-01-08', '20:00', '20:30'] };
for (const m of matchs) { const x = HORAIRES[m.j + m.p + m.a + m.b]; if (x && m.d == x[0] && m.h == x[1]) m.h = x[2]; }
const neuf = { saison, matchs, classement };
if (inconnus.length) console.log('::warning::Club inconnu, identifiant FFBB ' + inconnus.join(', '));
const pb = verifier(neuf, vieux);
if (pb.length) { console.log('::error::Mise à jour refusée, les anciennes données sont gardées : ' + pb.join(' ; ')); process.exit(1); }
const cle = m => m.j + m.p + m.a + m.b, av = new Map((vieux?.matchs || []).map(m => [cle(m), m]));
// un lien trouvé auparavant n'est pas perdu si la fédération ne le donne pas
for (const m of matchs) { const o = av.get(cle(m)); if (!m.v && o?.v && o.d == m.d) m.v = o.v; if (o?.v == m.v && o?.n) m.n = 1; }
// Une chaîne de club diffuse aussi les jeunes, la réserve, des interviews... On les écarte d'après le titre.
const net = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const NM1 = /\bnm ?1\b|nationale (masculine )?1\b/, AUTRES = /\bu ?(1[0-9]|2[0-3])\b|\bespoirs?\b|\bn[mf] ?[23]\b|\bnf ?1\b|\blf ?2\b|\blfb\b|\bpn[mf]\b|\breserve\b|feminin|\bcadet|\bjunior|\bminime|\bbenjamin/, PAROLE = /interview|conference|podcast|resume|highlight|temps forts|presentation/;
const VILLES = {ANG:'angers',BER:'berck|opale sud|abbr',BES:'besancon',BOR:'bordeaux|jsa',BOU:'boulogne|bcob',CHL:'challans',CHM:'charleville',CHR:'chartres',FOU:'fougere',LAV:'laval',LSV:'sables',LOO:'loon',LOR:'lorient',LYO:'lyon',MUL:'mulhouse',ORC:'orchies',REN:'rennes',STV:'vallier|svbd',SAL:'salon|psb',SCA:'scabb|chamond',TAR:'tarbes|utmb',TOU:'toulouse|tbc',TRS:'tours',VDS:'val.de.seine|vsb',VIT:'vitre'};
// pertinence du titre : 3 = l'adversaire est nommé, 2 = NM1, 1 = titre neutre, 0 = ce n'est pas ce match
const pertinence = (titre, m) => { const t = net(titre); if (PAROLE.test(t) || AUTRES.test(t) && !NM1.test(t)) return 0; return VILLES[m.b] && new RegExp('\\b(' + VILLES[m.b] + ')').test(t) ? 3 : NM1.test(t) ? 2 : 1; };
// écart toléré avec l'heure du match, en minutes ; un titre neutre n'est accepté qu'à partir du jour du match
const marge = (titre, m) => [-1, m.d <= auj ? 45 : -1, 90, 90][pertinence(titre, m)];
const jours = n => paris(new Date(+now + n * 864e5)).d;
if (KEY) {
  const api = async (r, q) => (await lire(YT + r + '?' + new URLSearchParams({ ...q, key: KEY }))).json();
  const tait = e => String(e.message).replaceAll(KEY, '***');
  const minutes = m => { const [h, n] = m.h.split(':'); return +h * 60 + +n; };
  const commence = m => m.d < auj || m.d == auj && paris(now).min >= minutes(m) + 10; // coup d'envoi passé de 10 minutes
  const anciens = new Map(matchs.map(m => [m, av.get(cle(m))])), morts = new Set(), doutes = new Set(); let controle = false;
  // 1. Contrôle des liens connus : vidéo supprimée ou privée, ou direct programmé qui n'a jamais démarré
  try {
    const ids = [...new Set(matchs.flatMap(m => [m.v, anciens.get(m)?.d == m.d && anciens.get(m).v]).filter(Boolean))], la = new Map();
    for (let i = 0; i < ids.length; i += 50) for (const v of (await api('videos', { part: 'status,liveStreamingDetails,snippet', id: ids.slice(i, i + 50).join(','), maxResults: 50 })).items) la.set(v.id, v);
    // simple signalement : direct dont le jour ou le titre ne colle pas avec le match
    for (const m of matchs) { const v = la.get(m.v), t = v?.liveStreamingDetails?.actualStartTime; if (t && (paris(new Date(t)).d != m.d || !pertinence(v.snippet?.title, m))) console.log('Lien à vérifier', m.d, m.a, m.b, m.v, '|', v.snippet?.title, '|', t); }
    console.log(`Contrôle : ${matchs.filter(m => m.v).length} liens, ${matchs.filter(m => la.get(m.v)?.liveStreamingDetails?.actualStartTime).length} directs comparés à la date et au titre (adversaire nommé pour ${matchs.filter(m => pertinence(la.get(m.v)?.snippet?.title, m) == 3).length}), ${matchs.filter(m => la.has(m.v) && !la.get(m.v).liveStreamingDetails).length} vidéos sans horaire de direct.`);
    if (process.env.AUDIT) for (const m of matchs) if (la.has(m.v) && pertinence(la.get(m.v).snippet?.title, m) < 3) console.log('Adversaire non nommé', m.d, m.h, m.a, m.b, m.v, '|', la.get(m.v).snippet?.title);
    const jamais = v => v?.liveStreamingDetails && !v.liveStreamingDetails.actualStartTime;
    const avec = matchs.filter(m => m.v), absents = avec.filter(m => !la.has(m.v));
    if (absents.length > Math.max(5, avec.length / 3)) console.log('::warning::YouTube, trop de vidéos absentes, contrôle ignoré');
    else { controle = true; for (const m of avec) {
      const mort = !la.has(m.v), o = anciens.get(m);
      if (!mort && !(commence(m) && jamais(la.get(m.v)))) continue;
      // la fédération donne encore le mauvais lien, mais on avait déjà trouvé le bon
      if (o?.v && o.d == m.d && o.v != m.v && la.has(o.v) && !(commence(m) && jamais(la.get(o.v)))) { m.v = o.v; if (o.n) m.n = 1; else delete m.n; continue; }
      if (mort) { m.v = ''; delete m.n; morts.add(m); } else doutes.add(m);
    } }
  } catch (e) { console.log('::warning::YouTube, contrôle des vidéos : ' + tait(e)); }
  // 2. Recherche sur la chaîne du club, pour les matchs sans lien ou au lien douteux
  const vus = new Map();
  for (const m of matchs.filter(m => (!m.v || doutes.has(m)) && CHAINES[m.a] && m.d >= jours(-10) && m.d <= jours(7))) try {
    if (!vus.has(m.a)) {
      const c = CHAINES[m.a], pl = c[0] == '@' ? (await api('channels', { part: 'contentDetails', forHandle: c })).items?.[0]?.contentDetails.relatedPlaylists.uploads : c;
      const ids = pl ? (await api('playlistItems', { part: 'contentDetails', playlistId: pl, maxResults: 50 })).items.map(i => i.contentDetails.videoId) : [];
      vus.set(m.a, ids.length ? (await api('videos', { part: 'liveStreamingDetails,snippet', id: ids.join(',') })).items : []);
    }
    const t0 = minutes(m);
    const ok = vus.get(m.a).map(v => { const l = v.liveStreamingDetails, t = l && (l.scheduledStartTime || l.actualStartTime); if (!t || v.id == m.v || commence(m) && !l.actualStartTime && doutes.has(m)) return null; const p = paris(new Date(t)); return p.d == m.d && Math.abs(p.min - t0) <= marge(v.snippet?.title, m) ? { f: pertinence(v.snippet?.title, m), id: v.id, vrai: commence(m) && !l.actualStartTime ? 1 : 0, e: Math.abs(p.min - t0) } : null; }).filter(Boolean).sort((x, y) => x.vrai - y.vrai || y.f - x.f || x.e - y.e);
    if (ok[0]) { m.v = ok[0].id; delete m.n; morts.delete(m); doutes.delete(m); console.log('Direct trouvé', m.a, m.b, m.v); }
  } catch (e) { console.log('::warning::YouTube, ' + m.a + ' : ' + tait(e)); vus.set(m.a, []); }
  // q = 1 : le coup d'envoi est passé mais ce direct n'a pas démarré, et aucun autre n'a été trouvé
  for (const m of matchs) if (m.v && (controle ? doutes.has(m) : anciens.get(m)?.q && anciens.get(m).v == m.v)) m.q = 1;
  // r = 1 : la vidéo a été retirée ou passée en privé après le match (Tours le fait à chaque fois)
  for (const m of matchs) if (!m.v && m.d <= auj && (morts.has(m) || anciens.get(m)?.r && anciens.get(m).d == m.d)) m.r = 1;
}
// n = 1 : le club bloque l'affichage de sa vidéo hors de YouTube
for (const m of matchs.filter(m => m.v && av.get(cle(m))?.v != m.v)) try { const r = await fetch(OE + '?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + m.v), { signal: AbortSignal.timeout(15000) }); if (r.status == 401) m.n = 1; } catch {}
const { maj, ...reste } = vieux || {};
if (JSON.stringify(reste) == JSON.stringify(neuf)) console.log('Rien de nouveau.');
else { await writeFile(F, JSON.stringify({ maj: now.toISOString(), ...neuf })); console.log(`Mis à jour : ${matchs.length} matchs, ${matchs.filter(m => m.s).length} scores, ${matchs.filter(m => m.v).length} vidéos.`); }
