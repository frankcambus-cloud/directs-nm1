import test from 'node:test'; import assert from 'node:assert/strict';
import { resume, quantile } from '../mesure/livestat.mjs';
test('mesure : les cinq se comptent equipe par equipe, sans nom ni score', () => {
  const j = n => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, { starter: i < n ? 1 : 0, photoT: i ? 'x' : '', familyName: 'Secret' }]));
  const s = resume({ tm: { 1: { pl: j(5), score: 87 }, 2: { pl: j(4) } }, period: 1, clock: '09:41', pbp: [1, 2] });
  assert.equal(s.cinq, '5/4'); assert.equal(s.joueurs, '10/10'); assert.equal(s.photos, '9/9');
  assert.ok(!/Secret|87/.test(JSON.stringify(s)));
  assert.equal(resume({}).joueurs, ''); assert.equal(quantile([], .5), null); assert.equal(quantile([30, 10, 20], .5), 20);
});
