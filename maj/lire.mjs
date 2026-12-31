// Lit les pages de nm1.ffbb.com. Fonctions pures, sans réseau.
export const CODES = {33:'ANG',253:'BER',13303:'BES',296:'BOR',1704:'BOU',341:'CHL',361:'CHM',1719:'CHR',345:'FOU',15605:'LAV',14016:'LSV',14914:'LOO',247:'LOR',14469:'LYO',13367:'MUL',1851:'ORC',256:'PFB',1902:'REN',285:'STV',15487:'SAL',1703:'SCA',2937:'TAR',1844:'TOU',13305:'TRS',15486:'VDS',269:'VIT'};
// Autres numéros vus à la FFBB le 31/12/2026, vérifiés par les bilans des clubs. À défaut, le nom dans l'adresse suffit.
const AUTRES = { 9092: 'CHL', 8309: 'BOR', 8970: 'LAV' }, NOMS = { challans: 'CHL', bordeaux: 'BOR', laval: 'LAV' };
const club = (id, nom) => CODES[id] || AUTRES[id] || NOMS[nom];
export const idVideo = u => (u || '').match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})(?![\w-])/)?.[1] || '';
// saison : année de septembre
export function lireMatchs(html, saison) {
  const out = [], inconnus = new Set();
  for (const [li] of html.matchAll(/<li class="display-games__third-list__entry[\s\S]*?<\/li>/g)) {
    const t = li.match(/(\d\d)\/(\d\d)\s+(\d\d:\d\d)/), eq = [...li.matchAll(/\/media\/team\/(\d+)\./g)].map(x => x[1]);
    if (!t || eq.length < 2) continue;
    const [a, b] = eq.map(i => club(i) || (inconnus.add(i), ''));
    if (!a || !b) continue;
    const s = [...li.matchAll(/class="team__score[^"]*">\s*(\d*)\s*</g)].map(x => x[1]);
    const g = li.match(/Journée\s+(\d+)(?:,\s*Group\s+(\w))?/);
    const an = +t[2] >= 8 ? saison : saison + 1;
    out.push({ d: `${an}-${t[2]}-${t[1]}`, h: t[3], j: g?.[1] || '', p: g?.[2] || '', a, b,
      s: s[0] && s[1] && +s[0] + +s[1] > 0 ? s[0] + '-' + s[1] : '',
      v: idVideo(li.match(/direct-link" href="([^"]*)"/)?.[1]?.replace(/&amp;/g, '&')),
      x: li.match(/FFBB\/(\d+)/)?.[1] || '' });
  }
  out.sort((m, n) => (m.d + m.h + m.p).localeCompare(n.d + n.h + n.p));
  return { matchs: out, inconnus: [...inconnus] };
}
export function lireClassement(html) {
  const r = {};
  for (const [, p, table] of html.matchAll(/poule\s+([A-Z])\s*<\/h2>[\s\S]*?(<table[\s\S]*?<\/table>)/g))
  {
    let trou = false;
    r[p] = [...table.matchAll(/<tr>[\s\S]*?<\/tr>/g)].map(([tr]) => {
      const e = tr.match(/\/equipe\/(\d+)-([\w-]*)/), c = club(e?.[1], e?.[2]), n = [...tr.matchAll(/<td class="right[^"]*">\s*(-?[\d.]+|-)\s*<\/td>/g)].map(x => +x[1] || 0);
      if (!c && n.length >= 5 && n[1] > 0) trou = true;
      return c && n.length >= 5 && n[1] > 0 ? [c, n[0], n[1], n[2], n[3], n.at(-1)] : null;
    }).filter(Boolean);
    if (trou) r[p] = null; // un club qui a joué n'est pas reconnu : ce classement aurait un trou
  }
  return r;
}
// Refuse des données manifestement incomplètes : on garde alors les anciennes.
export function verifier(neuf, vieux) {
  const joues = d => d?.matchs?.filter(m => m.s).length || 0, e = [];
  if (neuf.matchs.length < 100) e.push(`seulement ${neuf.matchs.length} matchs lus`);
  if (vieux?.saison == neuf.saison && joues(neuf) < joues(vieux) - 3) e.push(`${joues(neuf)} scores au lieu de ${joues(vieux)}`);
  // un match reporté garde sa journée et ses équipes : seule une vraie disparition compte
  if (vieux?.saison == neuf.saison) {
    const cle = m => m.j + m.p + m.a + m.b, la = new Set(neuf.matchs.map(cle)), perdus = vieux.matchs.filter(m => !la.has(cle(m)));
    if (perdus.length > 3) e.push(`${perdus.length} matchs ont disparu du calendrier`);
  }
  for (const p of ['A', 'B']) if ((neuf.classement[p]?.length || 0) < 8) e.push(`classement ${p} incomplet`);
  return e;
}
