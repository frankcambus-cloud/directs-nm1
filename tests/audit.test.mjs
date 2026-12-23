// Lance le vrai robot contre une fausse FFBB et un faux YouTube. Usage : node --test tests/
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
import { mkdtempSync, mkdirSync, cpSync, readFileSync as lit, writeFileSync as ecrit } from 'node:fs'; import { tmpdir } from 'node:os'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const SRC = process.env.SRC || fileURLToPath(new URL('..', import.meta.url)), T = mkdtempSync(tmpdir() + '/hs-'), F = T + '/site/data.json';
mkdirSync(T + '/site'); cpSync(SRC + '/maj', T + '/maj', { recursive: true });
const { CODES } = await import(T + '/maj/lire.mjs'), ID = Object.fromEntries(Object.entries(CODES).map(([i, c]) => [c, i]));
// données figées : le vrai calendrier, ramené à la veille du 8 janvier
const base = JSON.parse(lit(SRC + '/site/data.json')); base.matchs.forEach(m => { delete m.n; delete m.r; delete m.q; if (m.d >= '2027-01-01') { m.s = ''; m.v = ''; } });
let S;
const est = m => m.a == 'TOU' && m.b == 'ANG';
const cal = () => S.matchs.map(m => { const v = est(m) ? S.ff : m.v; return `<li class="display-games__third-list__entry "> ${m.d.slice(8)}/${m.d.slice(5, 7)} ${m.h} ${v ? `<a class="direct-link" href="https://www.youtube.com/watch?v=${v}">` : ''} Journée ${m.j}, Group ${m.p} <div href="/FFBB/${m.x}/">${[m.a, m.b].map((c, k) => `<img src="/media/team/${ID[c]}.svg"/><span class="team__score">${m.s ? m.s.split('-')[k] : ''}</span>`).join('')}</div></li>`; }).join('\n');
const cla = () => ['A', 'B'].map(p => `poule ${p}</h2><table>${base.classement[p].map(([c, ...v]) => `<tr> <a href="/equipe/${ID[c]}-x">${v.map(y => `<td class="right">${y}</td>`).join('')}</tr>`).join('')}</table>`).join('');
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), J = o => r.end(JSON.stringify(o)), p = u.searchParams;
  if (u.pathname == '/f/calendrier') return r.end(cal()); if (u.pathname == '/f/classement') return r.end(cla()); if (u.pathname == '/oe') return r.end('{}');
  const fiche = id => S.la[id] ? { id, status: {}, snippet: { title: S.la[id].t }, liveStreamingDetails: { scheduledStartTime: S.la[id].s, ...(S.la[id].a && { actualStartTime: S.la[id].a }) } } : { id, status: {}, snippet: { title: 'NM1' } };
  if (u.pathname == '/yt/channels') return J({ items: [{ contentDetails: { relatedPlaylists: { uploads: 'UU' + p.get('forHandle') } } }] });
  if (u.pathname == '/yt/playlistItems') return J({ items: (p.get('playlistId').includes('toulouse') ? Object.keys(S.la) : []).map(videoId => ({ contentDetails: { videoId } })) });
  if (u.pathname == '/yt/videos') return J({ items: p.get('id').split(',').filter(id => !id.startsWith('TEST') || S.la[id]).map(fiche) });
  r.end();
}); await new Promise(o => srv.listen(0, '127.0.0.1', o)); test.after(() => srv.close());
const URL_ = `http://127.0.0.1:${srv.address().port}/`;
const robot = async (now, etat, neuf = true) => {
  S = { ff: '', la: {}, matchs: base.matchs, ...etat }; if (neuf) ecrit(F, JSON.stringify(base));
  const code = await new Promise(o => spawn(process.execPath, [T + '/maj/maj.mjs'], { stdio: 'ignore', env: { PATH: process.env.PATH, NO_PROXY: '*', YT_KEY: 'k', NOW: now, FFBB_URL: URL_ + 'f/', OE_URL: URL_ + 'oe', YT_API: URL_ + 'yt/' } }).on('close', o));
  const d = JSON.parse(lit(F)); return { code, n: d.matchs.length, m: d.matchs.find(est) };
};
const A = 'TEST0000001', B = 'TEST0000002', H = h => `2027-01-08T${h}:00Z`; // heures UTC : 19:30 = 20 h 30 à Paris

test('1. le titre du match bat un direct générique mieux placé dans l\'heure', async () => {
  assert.equal((await robot(H('12:00'), { la: { [A]: { t: 'Live événement du club', s: H('19:30') }, [B]: { t: 'Toulouse - Angers NM1', s: H('19:40') } } })).m.v, B);
});
test('1 bis. un titre générique n\'est accepté que le jour du match', async () => {
  const la = { [A]: { t: 'Live événement du club', s: H('19:30') } };
  assert.equal((await robot('2027-01-06T12:00:00Z', { la })).m.v, ''); assert.equal((await robot(H('12:00'), { la })).m.v, A);
});
test('1 ter. jeunes, réserve et interviews refusés', async () => {
  for (const t of ['U18 France : Toulouse - Angers', 'Espoirs : TBC - Pau', 'NM3 | TBC 2 - Angers 2', 'Interview NM1 avant Angers']) assert.equal((await robot(H('12:00'), { la: { [A]: { t, s: H('19:30') } } })).m.v, '', t);
});
test('3. direct jamais lancé et sans remplaçant : gardé mais signalé, puis signal levé au démarrage', async () => {
  const x = await robot(H('19:45'), { ff: A, la: { [A]: { t: 'NM1 Toulouse - Angers', s: H('19:30') } } });
  assert.equal(x.m.v, A); assert.equal(x.m.q, 1);
  const y = await robot(H('19:55'), { ff: A, la: { [A]: { t: 'NM1 Toulouse - Angers', s: H('19:30'), a: H('19:50') } } }, false);
  assert.equal(y.m.v, A); assert.equal(y.m.q, undefined);
});
test('3 bis. pas de signal avant le coup d\'envoi', async () => {
  assert.equal((await robot(H('19:00'), { ff: A, la: { [A]: { t: 'NM1 Toulouse - Angers', s: H('19:30') } } })).m.q, undefined);
});
test('4. disparition de 40 matchs à venir : données refusées', async () => {
  const futurs = base.matchs.filter(m => m.d >= '2027-01-15').slice(0, 40), x = await robot(H('12:00'), { matchs: base.matchs.filter(m => !futurs.includes(m)) });
  assert.notEqual(x.code, 0); assert.equal(x.n, base.matchs.length);
});
test('4 bis. un match reporté reste accepté', async () => {
  const x = await robot(H('12:00'), { matchs: base.matchs.map(m => est(m) ? { ...m, d: '2027-01-27' } : m) }); assert.equal(x.code, 0); assert.equal(x.m.d, '2027-01-27');
});
const page = lit(SRC + '/site/index.html', 'utf8');
test('2. sans score final, un match n\'est pas dit terminé à 2 h 16', () => {
  const st = new Function('return ' + page.match(/const st=(m=>\{.*?\});/s)[1])(), t = min => ({ t: Date.now() - min * 6e4, s: '' });
  assert.equal(st(t(-5)), 0); assert.equal(st(t(60)), 1); assert.equal(st(t(136)), 1); assert.equal(st(t(170)), 1); assert.equal(st(t(200)), 2); assert.equal(st({ ...t(110), s: '80-70' }), 2);
  assert.match(page, /score en attente/);
});
test('5. la date affichée est présentée comme celle du dernier changement', () => assert.match(page, /Dernier changement : le <span id="maj">/));
