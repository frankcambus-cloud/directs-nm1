// Le 31/12/2026, la FFBB a remplacé trois clubs par « correspondance_erreur » : le classement perdait trois lignes.
import test from 'node:test'; import assert from 'node:assert/strict'; 
import { lireClassement as nm1, CODES } from '../maj/lire.mjs'; import { lireClassement as lf2, CODES as C2 } from '../lf2/lire.mjs';
const li = (id, v) => `<tr> <a href="/equipe/${id}-x">${v.map(y => `<td class="right">${y}</td>`).join('')}</tr>`;
const ids = Object.keys(CODES), t = (p, l) => `poule ${p}</h2><table>${l}</table>`, v = [20, 15, 5, 10, 3];
test('un club inconnu qui a joué rend sa poule illisible, pas l\'autre', () => {
  const r = nm1(t('A', li(ids[0], v)) + t('B', li(ids[1], v) + li('999998', v))); assert.equal(r.A.length, 1); assert.equal(r.B, null); });
test('un club sans match n\'empêche rien', () => { assert.equal(nm1(t('A', li(ids[0], v) + li('999999', [0, 0, 0, 0, 0]))).A.length, 1); });
test('même règle en LF2', () => { const i = Object.keys(C2); assert.equal(lf2(`<table>${li(i[0], v)}</table>`).length, 1); assert.equal(lf2(`<table>${li(i[0], v)}${li('999999', v)}</table>`), null); });
test('Challans, Bordeaux et Laval sont reconnus par leurs deux numéros, ou par leur nom', () => {
  const l = ['341-challans', '9092-correspondance-erreur-9092', '777-challans', '8309-x', '296-bordeaux', '8970-x', '888-laval'].map(e => li('', v).replace('/equipe/-x', '/equipe/' + e)).join('');
  assert.deepEqual(nm1(t('B', l)).B.map(x => x[0]), ['CHL', 'CHL', 'CHL', 'BOR', 'BOR', 'LAV', 'LAV']); });
