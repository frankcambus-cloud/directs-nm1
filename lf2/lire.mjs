// Lit les pages de lf2.ffbb.com (même gabarit que nm1.ffbb.com). Fonctions pures, sans réseau.
export const CODES = {449:'ROC',2657:'SAH',2660:'MDV',2662:'NIC',13655:'RMS',13656:'PFF',13657:'MTB',13660:'AUL',14708:'VOI',14717:'MON',14901:'FEY',15455:'RBH',15707:'GEI',15708:'TRI'};
// clubs qui ne diffusent pas sur YouTube : un lien YouTube donné par la fédération est forcément une erreur
export const AILLEURS = { RBH: 'delaunayplus.com' };
export const lienAilleurs = (u, c) => { try { const x = new URL(u); return AILLEURS[c] && x.protocol == 'https:' && x.hostname.replace(/^www\./, '') == AILLEURS[c] ? x.href : ''; } catch { return ''; } };
export const idVideo = u => (u || '').match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})(?![\w-])/)?.[1] || '';
// saison : année de septembre
export function lireMatchs(html, saison) {
  const out = [], inconnus = new Set();
  for (const [li] of html.matchAll(/<li class="display-games__third-list__entry[\s\S]*?<\/li>/g)) {
    const t = li.match(/(\d\d)\/(\d\d)\s+(\d\d:\d\d)/), eq = [...li.matchAll(/\/media\/team\/(\d+)\./g)].map(x => x[1]);
    if (!t || eq.length < 2) continue;
    const [a, b] = eq.map(i => CODES[i] || (inconnus.add(i), ''));
    if (!a || !b) continue;
    const s = [...li.matchAll(/class="team__score[^"]*">\s*(\d*)\s*</g)].map(x => x[1]);
    const g = li.match(/Journée\s+(\d+)(?:,\s*Group\s+(\w))?/);
    const lien = li.match(/direct-link" href="([^"]*)"/)?.[1]?.replace(/&amp;/g, '&') || '', l = lienAilleurs(lien, a);
    const an = +t[2] >= 8 ? saison : saison + 1;
    out.push({ d: `${an}-${t[2]}-${t[1]}`, h: t[3], j: g?.[1] || '', p: '', a, b,
      s: s[0] && s[1] && +s[0] + +s[1] > 0 ? s[0] + '-' + s[1] : '',
      v: AILLEURS[a] ? '' : idVideo(lien), ...(l && { l }),
      x: li.match(/FFBB\/(\d+)/)?.[1] || '' });
  }
  out.sort((m, n) => (m.d + m.h + m.p).localeCompare(n.d + n.h + n.p));
  return { matchs: out, inconnus: [...inconnus] };
}
// poule unique
export function lireClassement(html) {
  let trou = false;
  const l = [...(html.match(/<table[\s\S]*?<\/table>/)?.[0] || '').matchAll(/<tr>[\s\S]*?<\/tr>/g)].map(([tr]) => {
    const c = CODES[tr.match(/\/equipe\/(\d+)-/)?.[1]], n = [...tr.matchAll(/<td class="right[^"]*">\s*(-?[\d.]+|-)\s*<\/td>/g)].map(x => +x[1] || 0);
    if (!c && n.length >= 5 && n[1] > 0) trou = true;
    return c && n.length >= 5 && n[1] > 0 ? [c, n[0], n[1], n[2], n[3], n.at(-1)] : null;
  }).filter(Boolean);
  return trou ? null : l; // un club qui a joué n'est pas reconnu : ce classement aurait un trou
}
// Refuse des données manifestement incomplètes : on garde alors les anciennes.
export function verifier(neuf, vieux) {
  const joues = d => d?.matchs?.filter(m => m.s).length || 0, e = [];
  if (neuf.matchs.length < 100) e.push(`seulement ${neuf.matchs.length} matchs lus`);
  if (vieux?.saison == neuf.saison && joues(neuf) < joues(vieux) - 3) e.push(`${joues(neuf)} scores au lieu de ${joues(vieux)}`);
  // un match reporté garde sa journée et ses équipes : seule une vraie disparition compte
  if (vieux?.saison == neuf.saison) {
    const cle = m => m.j + m.a + m.b, la = new Set(neuf.matchs.map(cle)), perdus = vieux.matchs.filter(m => !la.has(cle(m)));
    if (perdus.length > 3) e.push(`${perdus.length} matchs ont disparu du calendrier`);
  }
  if ((neuf.classement?.length || 0) < 12) e.push('classement incomplet');
  return e;
}
