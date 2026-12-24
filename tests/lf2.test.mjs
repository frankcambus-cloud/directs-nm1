// Robot LF2 contre une fausse FFBB et un faux YouTube. Usage : node --test tests/
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
import { mkdtempSync, mkdirSync, cpSync, readFileSync as lit, writeFileSync as ecrit } from 'node:fs'; import { tmpdir } from 'node:os'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const SRC = fileURLToPath(new URL('..', import.meta.url)), T = mkdtempSync(tmpdir() + '/lf2-'), F = T + '/site/lf2/data.json';
mkdirSync(T + '/site/lf2', { recursive: true }); cpSync(SRC + '/lf2', T + '/lf2', { recursive: true });
const { CODES, lireMatchs } = await import(T + '/lf2/lire.mjs'), ID = Object.fromEntries(Object.entries(CODES).map(([i, c]) => [c, i]));
const base = JSON.parse(lit(SRC + '/site/lf2/data.json')); base.matchs.forEach(m => { for (const k of ['n', 'r', 'q', 'l']) delete m[k]; m.v = ''; if (m.d >= '2027-01-01') m.s = ''; });
let S; const YT = 'https://www.youtube.com/watch?v=';
const li = (m, u) => `<li class="display-games__third-list__entry "> ${m.d.slice(8)}/${m.d.slice(5, 7)} ${m.h} ${u ? `<a class="direct-link" href="${u}">` : ''} Journée ${m.j}, Group A <div href="/FFBB/${m.x}/">${[m.a, m.b].map((c, k) => `<img src="/media/team/${ID[c]}.svg"/><span class="team__score">${m.s ? m.s.split('-')[k] : ''}</span>`).join('')}</div></li>`;
const cla = () => `<table>${base.classement.map(([c, ...v]) => `<tr> <a href="/equipe/${ID[c]}-x">${v.map(y => `<td class="right">${y}</td>`).join('')}</tr>`).join('')}</table>`;
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), J = o => r.end(JSON.stringify(o)), p = u.searchParams;
  if (u.pathname == '/f/calendrier') return r.end(base.matchs.slice(0, S.n || 999).map(m => li(m, S.u[m.a + m.b])).join('\n')); if (u.pathname == '/f/classement') return r.end(cla()); if (u.pathname == '/oe') return r.end('{}');
  const f = id => { const v = S.la[id]; return { id, status: {}, contentDetails: { duration: v.dur || 'PT2H' }, snippet: { title: v.t, publishedAt: v.pub || v.s }, ...(v.s && { liveStreamingDetails: { scheduledStartTime: v.s, actualStartTime: v.s } }) }; };
  if (u.pathname == '/yt/channels') return J({ items: [{ contentDetails: { relatedPlaylists: { uploads: p.get('forHandle') } } }] });
  if (u.pathname == '/yt/playlistItems') return J({ items: Object.keys(S.la).filter(i => S.la[i].c == p.get('playlistId')).map(videoId => ({ contentDetails: { videoId } })) });
  if (u.pathname == '/yt/videos') return J({ items: p.get('id').split(',').filter(i => S.la[i]).map(f) });
  r.end();
}); await new Promise(o => srv.listen(0, '127.0.0.1', o)); test.after(() => srv.close());
const U = `http://127.0.0.1:${srv.address().port}/`, A = 'TEST0000001', B = 'TEST0000002';
const robot = async (e, now = '2026-12-20T09:00:00Z', garde) => { S = { u: {}, la: {}, ...e }; if (!garde) ecrit(F, JSON.stringify(base));
  const code = await new Promise(o => spawn(process.execPath, [T + '/lf2/maj.mjs'], { stdio: 'ignore', env: { PATH: process.env.PATH, NO_PROXY: '*', YT_KEY: 'k', NOW: now, FFBB_URL: U + 'f/', OE_URL: U + 'oe', YT_API: U + 'yt/' } }).on('close', o));
  const d = JSON.parse(lit(F)); return { code, n: d.matchs.length, de: (a, b) => d.matchs.find(m => m.a == a && m.b == b) }; };
const REIMS = { t: 'LIVE - Les Pétillantes - Mondeville / Ligue Féminine 2', s: '2026-12-19T18:50:00Z', c: '@champagnebasketfeminin4271' };
test('Rouen : jamais de lien YouTube, seul Delaunay+ est repris', async () => {
  const r = await robot({ u: { RBHPFF: YT + A, RMSMDV: YT + A, RBHFEY: 'https://delaunayplus.com/x' }, la: { [A]: REIMS } });
  assert.equal(r.de('RBH', 'PFF').v, ''); assert.equal(r.de('RMS', 'MDV').v, A); assert.equal(r.de('RBH', 'FEY').l, 'https://delaunayplus.com/x');
});
test('adresse étrangère refusée', () => { const m = base.matchs.find(m => m.a == 'RBH'); for (const u of ['https://delaunayplus.com.pirate.fr/x', 'javascript:alert(1)', 'http://delaunayplus.com/x']) assert.equal(lireMatchs(li(m, u), 2026).matchs[0].l, undefined, u); });
test('vidéo d\'un autre match écartée, la bonne est retrouvée et gardée', async () => {
  const la = { [A]: { t: 'MONTBRISON - NICE journée 2 de Ligue Féminine 2', s: '2026-10-03T17:50:00Z', c: '@ForezBasketball' }, [B]: { t: 'MONTBRISON - AULNOYE journée 13 ligue 2 féminine', s: '2026-12-19T18:55:00Z', c: '@ForezBasketball' } }, u = { MTBAUL: YT + A };
  assert.equal((await robot({ u, la })).de('MTB', 'AUL').v, B); assert.equal((await robot({ u, la }, undefined, true)).de('MTB', 'AUL').v, B);
});
test('chaîne partagée : l\'adversaire doit être nommé', async () => {
  const v = { s: '2026-12-12T17:00:00Z', c: '@FFBB_officiel' };
  assert.equal((await robot({ la: { [A]: { ...v, t: 'Équipe de France 3x3, le direct' } } })).de('PFF', 'RMS').v, ''); assert.equal((await robot({ la: { [A]: { ...v, t: 'LF2 PFBB 🆚 Champagne Basket Féminin' } } })).de('PFF', 'RMS').v, A);
});
test('replay remis en ligne : accepté s\'il dure un match, pas un résumé', async () => {
  const v = { t: 'Roche Vendée - Trith LF2', pub: '2026-12-20T08:00:00Z', c: '@larochevendee' };
  assert.equal((await robot({ la: { [A]: v } })).de('ROC', 'TRI').v, A); assert.equal((await robot({ la: { [A]: { ...v, dur: 'PT6M' } } })).de('ROC', 'TRI').v, '');
});
test('calendrier amputé refusé', async () => { const r = await robot({ n: 90 }); assert.equal(r.code, 1); assert.equal(r.n, 182); });
