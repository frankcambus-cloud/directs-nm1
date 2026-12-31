// Met à jour site/lf2/data.json depuis la FFBB, et depuis YouTube si la clé YT_KEY existe.
import { readFile, writeFile } from 'node:fs/promises';
import { lireMatchs, lireClassement, verifier, AILLEURS } from './lire.mjs';
const F = new URL('../site/lf2/data.json', import.meta.url), FFBB = process.env.FFBB_URL || 'https://lf2.ffbb.com/saison-reguliere-lf2/', KEY = process.env.YT_KEY || '';
const YT = process.env.YT_API || 'https://www.googleapis.com/youtube/v3/', OE = process.env.OE_URL || 'https://www.youtube.com/oembed';
const CHAINES = {ROC:['@larochevendee'],SAH:['@saintamandhainautbaskettv5473'],MDV:['@USOMondevilleBasket'],NIC:['@CavigalNiceBasket06'],RMS:['@champagnebasketfeminin4271'],PFF:['@FFBB_officiel'],MTB:['@ForezBasketball','@montbrisontvcom2169'],AUL:['@asabasketLF2'],VOI:['@PaysVoironnaisBasketClubPVBC'],MON:['@monaco_basket'],FEY:['@feytiatbasket8713'],GEI:['@CJSGeispolsheim-67118'],TRI:['@Hainauttv','@COTrithBasket']};
// chaînes partagées avec d'autres équipes ou d'autres sports : l'adversaire doit être nommé
const PARTAGEES = new Set(['@FFBB_officiel', '@Hainauttv', '@montbrisontvcom2169']);
const lire = async u => { const r = await fetch(u, { headers: { 'user-agent': 'HoopSide/1.0 (agrégateur de matchs LF2)'.normalize('NFD').replace(/[^\x20-\x7e]/g, '') }, signal: AbortSignal.timeout(40000) }); if (!r.ok) throw Error(u.split('?')[0] + ' : réponse ' + r.status); return r; };
const paris = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(t).map(x => [x.type, x.value])); return { d: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const now = process.env.NOW ? new Date(process.env.NOW) : new Date(), auj = paris(now).d;
let vieux = null; try { vieux = JSON.parse(await readFile(F, 'utf8')); } catch {}
const saison = +auj.slice(5, 7) >= 8 ? +auj.slice(0, 4) : +auj.slice(0, 4) - 1;
const { matchs, inconnus } = lireMatchs(await (await lire(FFBB + 'calendrier')).text(), saison);
let classement = lireClassement(await (await lire(FFBB + 'classement')).text());
if (!classement) { classement = vieux?.saison == saison && vieux.classement || []; console.log('::warning::Classement illisible à la FFBB, le précédent est gardé.'); }
const neuf = { saison, matchs, classement };
if (inconnus.length) console.log('::warning::Club inconnu, identifiant FFBB ' + inconnus.join(', '));
const pb = verifier(neuf, vieux);
if (pb.length) { console.log('::error::Mise à jour refusée, les anciennes données sont gardées : ' + pb.join(' ; ')); process.exit(1); }
const cle = m => m.j + m.a + m.b, av = new Map((vieux?.matchs || []).map(m => [cle(m), m]));
// un lien trouvé auparavant n'est pas perdu si la fédération ne le donne pas
for (const m of matchs) { const o = av.get(cle(m)); if (!m.v && o?.v && o.d == m.d) m.v = o.v; if (o?.v == m.v && o?.n) m.n = 1; }
// Une chaîne de club diffuse aussi les jeunes, la réserve, des interviews... On les écarte d'après le titre.
const net = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const LF2 = /\blf ?2\b|ligue (feminine )?2\b|ligue 2 (feminine|f)\b/, AUTRES = /\bu ?(1[0-9]|2[0-3])\b|\bespoirs?\b|\bn[mf] ?[1-3]\b|\blfb\b|wonderligue|\bpn[mf]\b|\breserve\b|masculin|\bgarcons\b|\bcadet|\bjunior|\bminime|\bbenjamin|\b3x3\b/, PAROLE = /interview|conference|podcast|resume|highlight|temps forts|presentation/;
const VILLES = {ROC:'roche|rvbc',SAH:'saint.amand|st.amand|sahb',MDV:'mondeville',NIC:'nice|cavigal',RMS:'reims|champagne|petillantes',PFF:'pole france|pfbb|cfbb',MTB:'montbrison|bcmf',AUL:'aulnoye',VOI:'voiron|pvbc',MON:'monaco',FEY:'feytiat',RBH:'rouen|bihorel',GEI:'geispolsheim|cjs',TRI:'trith'};
// pertinence du titre : 3 = l'adversaire est nommé, 2 = LF2, 1 = titre neutre, 0 = ce n'est pas ce match
const nomme = (t, c) => new RegExp('\\b(' + VILLES[c] + ')').test(t);
const pertinence = (titre, m) => { const t = net(titre); if (PAROLE.test(t) || AUTRES.test(t) && !LF2.test(t)) return 0; return nomme(t, m.b) ? 3 : LF2.test(t) ? 2 : 1; };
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
    // lien faux : la fédération donne parfois la vidéo d'un autre match (autre jour, ou même vidéo pour deux affiches)
    const faux = m => { const v = la.get(m.v), t = v?.liveStreamingDetails?.actualStartTime || v?.liveStreamingDetails?.scheduledStartTime; if (!v || pertinence(v.snippet?.title, m) == 3 && (!t || Math.abs(new Date(t) - new Date(m.d + 'T19:00:00Z')) < 3 * 864e5)) return false; return !!t && paris(new Date(t)).d != m.d || matchs.some(x => x != m && x.v == m.v && pertinence(v.snippet?.title, x) == 3); };
    const avec = matchs.filter(m => m.v), absents = avec.filter(m => !la.has(m.v));
    if (absents.length > Math.max(5, avec.length / 3)) console.log('::warning::YouTube, trop de vidéos absentes, contrôle ignoré');
    else { controle = true; for (const m of avec) {
      const mort = !la.has(m.v), autre = faux(m), o = anciens.get(m);
      if (!mort && !autre && !(commence(m) && jamais(la.get(m.v)))) continue;
      // la fédération donne encore le mauvais lien, mais on avait déjà trouvé le bon
      if (o?.v && o.d == m.d && o.v != m.v && la.has(o.v) && !(commence(m) && jamais(la.get(o.v)))) { m.v = o.v; if (o.n) m.n = 1; else delete m.n; continue; }
      if (autre) { console.log('Lien faux écarté', m.d, m.a, m.b, m.v, '|', la.get(m.v).snippet?.title); m.v = ''; delete m.n; continue; }
      if (mort) { m.v = ''; delete m.n; morts.add(m); } else doutes.add(m);
    } }
  } catch (e) { console.log('::warning::YouTube, contrôle des vidéos : ' + tait(e)); }
  // 2. Recherche sur la chaîne du club, pour les matchs sans lien ou au lien douteux. TOUT=1 : on remonte toute la saison
  const vus = new Map(), debut = process.env.TOUT ? saison + '-08-01' : jours(-10);
  const chaine = async c => {
    if (vus.has(c)) return vus.get(c);
    vus.set(c, []);
    const pl = (await api('channels', { part: 'contentDetails', forHandle: c })).items?.[0]?.contentDetails.relatedPlaylists.uploads, l = [];
    if (!pl) { console.log('::warning::Chaîne introuvable ' + c); return []; }
    for (let page = '', n = 0; n < (process.env.TOUT ? 12 : 1); n++) {
      const r = await api('playlistItems', { part: 'contentDetails', playlistId: pl, maxResults: 50, ...(page && { pageToken: page }) }), ids = r.items.map(i => i.contentDetails.videoId);
      if (ids.length) l.push(...(await api('videos', { part: 'liveStreamingDetails,snippet,contentDetails,status', id: ids.join(',') })).items);
      page = r.nextPageToken; if (!page || l.at(-1)?.snippet?.publishedAt < debut) break;
    }
    vus.set(c, l.map(v => ({ ...v, c }))); return vus.get(c);
  };
  // replay remis en ligne après coup : durée d'un match, adversaire nommé, publié dans la semaine qui suit
  const heures = d => { const x = String(d || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?/); return x ? +(x[1] || 0) + +(x[2] || 0) / 60 : 0; };
  const pris = new Set(matchs.map(m => m.v).filter(Boolean));
  for (const m of matchs.filter(m => (!m.v || doutes.has(m)) && CHAINES[m.a] && m.d >= debut && m.d <= jours(7))) for (const c of CHAINES[m.a]) try {
    const t0 = minutes(m);
    const ok = (await chaine(c)).map(v => {
      const l = v.liveStreamingDetails, t = l && (l.scheduledStartTime || l.actualStartTime), f = pertinence(v.snippet?.title, m);
      if (v.id == m.v || pris.has(v.id) || v.status?.privacyStatus == 'private' || PARTAGEES.has(c) && f < 3) return null;
      if (!t) { const x = (new Date(v.snippet?.publishedAt) - new Date(m.d + 'T18:00:00Z')) / 864e5; return f == 3 && commence(m) && heures(v.contentDetails?.duration) > 1 && x > 0 && x < 7 ? { f, id: v.id, vrai: 0, e: 999, t: v.snippet.title } : null; }
      if (commence(m) && !l.actualStartTime && doutes.has(m)) return null;
      const p = paris(new Date(t)); return p.d == m.d && Math.abs(p.min - t0) <= marge(v.snippet?.title, m) ? { f, id: v.id, vrai: commence(m) && !l.actualStartTime ? 1 : 0, e: Math.abs(p.min - t0), t: v.snippet?.title } : null;
    }).filter(Boolean).sort((x, y) => x.vrai - y.vrai || y.f - x.f || x.e - y.e);
    if (ok[0]) { m.v = ok[0].id; pris.add(m.v); delete m.n; morts.delete(m); doutes.delete(m); console.log('Direct trouvé', m.d, m.a, m.b, m.v, '|', ok[0].t); break; }
  } catch (e) { console.log('::warning::YouTube, ' + c + ' : ' + tait(e)); }
  // q = 1 : le coup d'envoi est passé mais ce direct n'a pas démarré, et aucun autre n'a été trouvé
  for (const m of matchs) if (m.v && (controle ? doutes.has(m) : anciens.get(m)?.q && anciens.get(m).v == m.v)) m.q = 1;
  // r = 1 : la vidéo a été retirée ou passée en privé après le match (Tours le fait à chaque fois)
  for (const m of matchs) if (!m.v && !AILLEURS[m.a] && m.d <= auj && (morts.has(m) || anciens.get(m)?.r && anciens.get(m).d == m.d)) m.r = 1;
}
// n = 1 : le club bloque l'affichage de sa vidéo hors de YouTube
for (const m of matchs.filter(m => m.v && av.get(cle(m))?.v != m.v)) try { const r = await fetch(OE + '?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + m.v), { signal: AbortSignal.timeout(15000) }); if (r.status == 401) m.n = 1; } catch {}
const { maj, ...reste } = vieux || {};
if (JSON.stringify(reste) == JSON.stringify(neuf)) console.log('Rien de nouveau.');
else { await writeFile(F, JSON.stringify({ maj: now.toISOString(), ...neuf })); console.log(`Mis à jour : ${matchs.length} matchs, ${matchs.filter(m => m.s).length} scores, ${matchs.filter(m => m.v).length} vidéos.`); }
