import test from 'node:test';
import assert from 'node:assert/strict';
import { Q, ORD, OPEN, chord, ivOf, position, positions, next, read, spell, moves, RSTR } from '../jeux/accords-guitare.js';

const each = f => { for (const k in Q) for (let r = 0; r < 12; r++) { const c = chord(r, k); for (const p of positions(c)) f(c, p, `${c.name} forme ${p.f} ${p.g}`) } };
function sane(c, p, id) {
  const deg = new Set(p.g.map((f, s) => { if (f == null) return; const iv = ivOf(c, OPEN[s] + f); assert.ok(iv, id + ' : note étrangère'); return iv[2] }).filter(Boolean));
  for (const iv of c.iv) if (iv[2] !== '5') assert.ok(deg.has(iv[2]), `${id} : manque ${iv[2]}`);
  const fr = p.g.filter(f => f > 0); assert.ok(p.g.every(f => f == null || f >= 0 && f <= 17), id);
  assert.ok(Math.max(...fr) - Math.min(...fr) <= 4, id + ' : trop écarté');
  assert.equal(ivOf(c, OPEN[RSTR[p.f]] + p.root)[2], '1', id + ' : fondamentale');
  assert.ok(p.fingers.every((n, s) => n <= 4 && (n > 0) === (p.g[s] > 0)), `${id} : doigts ${p.fingers}`);
  for (let n = 1; n <= 4; n++) assert.ok(new Set(p.g.filter((_, s) => p.fingers[s] === n)).size <= 1, `${id} : un doigt sur deux cases`);
}
test('chaque doigté contient les bonnes notes et reste jouable', () => each(sane));
test("l'accord suivant est jouable et proche de la main", () => each((c, p, id) => { const n = next(c, p); sane(n.c, n.p, id + ' -> ' + n.c.name); assert.equal(moves(c, n.c).length, 2);
  const m = g => { const a = g.filter(x => x != null); return (Math.min(...a) + Math.max(...a)) / 2 }; assert.ok(Math.abs(m(n.p.g) - m(p.g)) <= 4, `${id} -> ${n.c.name} ${n.p.g}`) }));
test('repères connus', () => {
  assert.deepEqual(position(chord(7, '7'), 'E').g, [3, 5, 3, 4, 3, 3]);
  assert.deepEqual(position(chord(2, 'm7'), 'C').g, [null, 5, 3, 5, 3, null]);
  assert.deepEqual(position(chord(0, ''), 'C').g, [null, 3, 2, 0, 1, 0]);
  assert.deepEqual(position(chord(5, ''), 'E').fingers, [1, 3, 4, 2, 1, 1]);
  assert.deepEqual(read('B♭m7').iv.map(i => spell(read('Bbm7'), i)), ['Si♭', 'Ré♭', 'Fa', 'La♭']);
  assert.equal(read('Dmaj7').k, 'maj7'); assert.equal(read('Dm7♭5').k, 'm7b5'); assert.equal(read('C♯dim7').name, 'C♯dim7'); assert.equal(read('H'), null);
  assert.equal(next(chord(2, 'm7'), position(chord(2, 'm7'), 'C')).c.name, 'G7');
  assert.equal(moves(chord(2, 'm7'), chord(7, '7'))[1], 'Do (♭7) descend d’un demi-ton sur Si, la tierce');
});
