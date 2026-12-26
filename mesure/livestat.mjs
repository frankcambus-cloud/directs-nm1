// Mesure ponctuelle : a quelle heure le live stat donne les effectifs et les cinq de depart,
// et a quel rythme il se met a jour. N'ecrit ni score ni nom de joueur, ne touche pas au site.
// Usage : node mesure/livestat.mjs <numero du match> [essai]
export const BASE = process.env.LIVESTAT || 'https://fibalivestats.dcd.shared.geniussports.com/data/';
export const resume = j => {
  const eq = Object.values(j.tm || {}).map(t => Object.values(t.pl || {}));
  return {
    joueurs: eq.map(l => l.length).join('/'),
    photos: eq.map(l => l.filter(p => p.photoT || p.photoS).length).join('/'),
    cinq: eq.map(l => l.filter(p => +p.starter === 1 || p.starter === true).length).join('/'),
    periode: +j.period || 0, chrono: String(j.clock ?? ''), actions: (j.pbp || []).length,
  };
};
export const quantile = (t, q) => t.length ? [...t].sort((a, b) => a - b)[Math.min(t.length - 1, Math.floor(q * t.length))] : null;
const heure = () => new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris' });
const attendre = s => new Promise(r => setTimeout(r, s * 1000));

async function principal(num, essai) {
  const pas = +process.env.PAS || 20, fin = Date.now() + (essai ? 60 : 4 * 3600) * 1000;
  const vu = {}, ecarts = []; let avant = {}, dernier = 0, lectures = 0, rates = 0, fige = 0;
  const note = (cle, texte) => { if (!(cle in vu)) { vu[cle] = heure(); console.log(vu[cle], texte); } };
  while (Date.now() < fin) {
    try {
      const r = await fetch(`${BASE}${num}/data.json`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!r.ok) note('http' + r.status, `reponse ${r.status}`);
      else {
        const s = resume(await r.json()); lectures++;
        note('fichier', 'le fichier existe');
        for (const c of ['joueurs', 'photos', 'cinq', 'periode']) if (s[c] !== avant[c]) console.log(heure(), `${c} : ${s[c]}`);
        if (s.cinq === '5/5') note('cinq', 'LES DEUX CINQ SONT COMPLETS');
        if (s.actions && s.chrono !== avant.chrono) note('jeu', 'LE CHRONO DU LIVE STAT DEMARRE');
        if (avant.chrono !== undefined && (s.actions !== avant.actions || s.chrono !== avant.chrono)) {
          if (dernier) ecarts.push(Math.round((Date.now() - dernier) / 1000));
          dernier = Date.now(); fige = 0;
        } else fige++;
        avant = s;
        // fini : 4e quart-temps ou plus, chrono a zero, rien ne bouge depuis dix minutes
        if (!essai && s.periode >= 4 && /^0?0:00/.test(s.chrono) && fige * pas > 600) break;
      }
    } catch (e) { rates++; note('panne', 'lecture ratee : ' + e.message); }
    await attendre(pas);
  }
  console.log('BILAN', JSON.stringify({ match: num, heures: vu, lectures, rates, changements: ecarts.length, ecartMedian: quantile(ecarts, .5), ecart90: quantile(ecarts, .9), pas }));
}
if (import.meta.url === 'file://' + process.argv[1]) await principal(process.argv[2], process.argv[3] === 'essai');
