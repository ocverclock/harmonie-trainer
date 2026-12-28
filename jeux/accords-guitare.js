/* Théorie et doigtés du dictionnaire d'accords, sans affichage (testé par tests/accords-guitare.test.js).
   Un doigté = 6 cases, du mi grave au mi aigu, comptées depuis le « sillet » de la forme CAGED. « x » : corde non jouée. */
export const mod = n => ((n % 12) + 12) % 12;
export const OPEN = [40, 45, 50, 55, 59, 64], ORD = ['C', 'A', 'G', 'E', 'D'];
export const FROOT = { C: 0, A: 9, G: 7, E: 4, D: 2 }, RSTR = { C: 1, A: 1, G: 0, E: 0, D: 2 };
const LET = 'CDEFGAB', LV = [0, 2, 4, 5, 7, 9, 11], FR = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const R = [0, 1, '1'], T = [4, 3, '3'], t = [3, 3, '♭3'], P = [7, 5, '5'], b5 = [6, 5, '♭5'], b7 = [10, 7, '♭7'], M7 = [11, 7, '7'], S = [9, 6, '6'], N = [2, 9, '9'], F4 = [5, 4, '4'];
export const DEG = { 1: 'la fondamentale', 2: 'la seconde', 3: 'la tierce', '♭3': 'la tierce mineure', 4: 'la quarte', 5: 'la quinte', '♭5': 'la quinte diminuée', '♯5': 'la quinte augmentée', 6: 'la sixte', '♭7': 'la septième mineure', 7: 'la septième majeure', '°7': 'la septième diminuée', 9: 'la neuvième', '♭9': 'la neuvième bémol' };
// n : suffixe, l : nom, iv : notes, s : doigtés, u : emploi, d : différence avec la forme majeure, to : [demi-tons, qualité, rôle]
const q = (g, n, l, iv, s, u, d, to) => ({ g, n, l, iv, s: Object.fromEntries(ORD.map((f, i) => [f, parse(s.split(' ')[i])])), u, d, to });
const parse = s => (s.match(/x|-?\d/g)).map(c => c === 'x' ? null : +c);
export const Q = {
  '': q(0, '', 'majeur', [R, T, P], 'x32010 x02220 32000x 022100 xx0232', 'Accord stable. C’est le I, le IV ou le V d’une tonalité majeure.', 'C’est la forme de base : toutes les autres se déduisent d’elle.', [5, '', 'le I va vers le IV']),
  m: q(0, 'm', 'mineur', [R, t, P], 'x3101x x02210 3100xx 022000 xx0231', 'Accord de repos en mineur, ou II, III et VI d’une tonalité majeure.', 'Baisse chaque tierce d’une case.', [5, '7', 'le II va vers le V']),
  sus2: q(0, 'sus2', 'sus2', [R, [2, 2, '2'], P], 'x3001x x02200 3000xx 0244xx xx0230', 'Ni majeur ni mineur : un son ouvert, pour colorer un accord majeur qui dure.', 'Descends la tierce de deux cases, sur la seconde.', [0, '', 'la seconde se résout sur la tierce']),
  sus4: q(0, 'sus4', 'sus4', [R, F4, P], 'x3301x x02230 3300xx 022200 xx0233', 'Une attente : la quarte veut redescendre sur la tierce. Très gospel.', 'Monte la tierce d’une case, sur la quarte.', [0, '', 'la quarte se résout sur la tierce']),
  add9: q(0, 'add9', 'add9', [R, T, P, N], 'x3203x x02420 32020x 0x2102 xx0-1-20', 'Un accord majeur plus lumineux, sans septième. Remplace un I ou un IV.', 'Ajoute la neuvième, deux cases au-dessus d’une fondamentale.', [5, 'add9', 'le I va vers le IV']),
  aug: q(0, 'aug', 'augmenté', [R, T, [8, 5, '♯5']], 'x3211x x0322x 32100x 0x211x xx0332', 'Un V qui tire plus fort : sa quinte augmentée monte vers la tierce de l’accord suivant.', 'Monte chaque quinte d’une case.', [5, '', 'le V va vers le I']),
  6: q(1, '6', 'sixte', [R, T, P, S], 'x3221x x02222 320000 0x-110x xx0202', 'Un I stable, plus rond qu’un maj7. Courant en blues, swing et gospel.', 'Ajoute la sixte, deux cases au-dessus d’une quinte.', [5, '6', 'le I va vers le IV']),
  m6: q(1, 'm6', 'mineur sixte', [R, t, P, S], 'x31213 x0x-110 312x3x 0x-100x xx0201', 'Accord de repos en mineur, ou IV mineur dans une tonalité majeure (couleur gospel).', 'Baisse la tierce d’une case et ajoute la sixte.', [7, '7b9', 'le Im va vers le V']),
  maj7: q(1, 'maj7', 'majeur 7', [R, T, P, M7], 'x32000 x02120 3x0002 021100 xx0222', 'Le I ou le IV en jazz : stable et doux.', 'Descends une fondamentale d’une case, sur la septième majeure.', [5, 'maj7', 'le I va vers le IV']),
  7: q(1, '7', 'septième', [R, T, P, b7], 'x3231x x02020 32300x 020100 xx0212', 'Le V, qui veut se poser une quarte plus haut. En blues, c’est aussi le I et le IV.', 'Descends une fondamentale de deux cases, sur la septième mineure.', [5, 'maj7', 'le V va vers le I']),
  m7: q(1, 'm7', 'mineur 7', [R, t, P, b7], 'x3131x x02010 3130xx 020000 xx0211', 'Le II d’un II–V–I, ou le VI d’une tonalité majeure.', 'Baisse la tierce d’une case, et une fondamentale de deux cases.', [5, '7', 'le II va vers le V']),
  m7b5: q(1, 'm7♭5', 'demi-diminué', [R, t, b5, b7], 'x313x2 x0101x 313x2x 0x00-1x xx0111', 'Le II d’un II–V–I mineur.', 'Pars du m7 et baisse la quinte d’une case.', [5, '7b9', 'le II mineur va vers le V']),
  dim7: q(1, 'dim7', 'diminué 7', [R, t, b5, [9, 7, '°7']], 'x31212 x01-11x 312x2x 0x-10-1x xx0101', 'Accord de passage : il relie deux accords par un demi-ton à la basse. La même forme se répète toutes les trois cases.', 'Pars du 7 et baisse d’une case la tierce, la quinte et la septième.', [1, 'm7', 'la basse monte d’un demi-ton']),
  mmaj7: q(1, 'mMaj7', 'mineur, 7 majeure', [R, t, P, M7], 'x3100x x02110 314x3x 021000 xx0221', 'Accord de passage en mineur, entre le mineur simple et le m7 : une voix descend par demi-tons.', 'Baisse la tierce d’une case, et une fondamentale d’une case aussi.', [0, 'm7', 'la septième descend']),
  '7sus4': q(1, '7sus4', '7 sus4', [R, F4, P, b7], 'x3331x x02030 3330xx 020200 xx0213', 'Retarde le V : joue-le juste avant le 7 du même nom.', 'Pars du 7 et monte la tierce d’une case.', [0, '7', 'la quarte se résout sur la tierce']),
  maj9: q(2, 'maj9', 'majeur 9', [R, T, P, M7, N], 'x3243x x0x424 32423x 0x1102 xx0-120', 'Un I ou un IV plus riche que le maj7.', 'Pars du maj7 et ajoute la neuvième, deux cases au-dessus d’une fondamentale.', [5, 'maj7', 'le I va vers le IV']),
  9: q(2, '9', 'neuvième', [R, T, P, b7, N], 'x3233x x0x423 32323x 020102 xx0-110', 'Un V ou un accord de blues plus riche que le 7. C’est le son funk et gospel.', 'Pars du 7 et ajoute la neuvième, deux cases au-dessus d’une fondamentale.', [5, 'maj7', 'le V va vers le I']),
  m9: q(2, 'm9', 'mineur 9', [R, t, P, b7, N], 'x3133x x0x413 3132xx 020002 xx0-210', 'Un II plus doux que le m7.', 'Pars du m7 et ajoute la neuvième, deux cases au-dessus d’une fondamentale.', [5, '9', 'le II va vers le V']),
  '7b9': q(2, '7♭9', '7 bémol 9', [R, T, P, b7, [1, 9, '♭9']], 'x3232x x0x323 3231xx 020101 xx0-11-1', 'Le V qui mène à un accord mineur.', 'Pars du 7 et ajoute la neuvième bémol, une case au-dessus d’une fondamentale.', [5, 'm7', 'le V va vers le I mineur'])
};
export const GROUPS = ['Trois sons et couleurs', 'Sixtes et septièmes', 'Neuvièmes'];
// Versions complètes des accords ouverts, quand elles diffèrent du doigté déplaçable
const OPENS = { 'G|': '320003', 'G|7': '320001', 'G|maj7': '320002', 'G|sus4': '330013', 'C|7': 'x32310', 'C|add9': 'x32030', 'E|6': '022120', 'E|m6': '022020', 'A|m6': 'x02212' };
const NAMES = { maj: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], min: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'], dim: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] };
const acc = s => [...s].reduce((a, c) => a + (c === '#' ? 1 : -1), 0), pcOf = s => mod(LV[LET.indexOf(s[0])] + acc(s.slice(1)));
export const pretty = s => s.replace(/#/g, '♯').replace(/^([A-G])b/, '$1♭');
export function chord(pc, k, rn) {
  rn = rn || NAMES[k === 'dim7' ? 'dim' : Q[k].iv[1] === t ? 'min' : 'maj'][pc];
  return { rn, root: pc, k, iv: Q[k].iv, name: pretty(rn) + Q[k].n };
}
export function spell(c, iv) { const i = LET.indexOf(c.rn[0]) + iv[1] - 1, l = i % 7; let d = mod(c.root + iv[0] - LV[l]); if (d > 6) d -= 12; return FR[l] + (d > 0 ? '♯'.repeat(d) : '♭'.repeat(-d)); }
export const ivOf = (c, m) => c.iv.find(x => x[0] === mod(m - c.root));
export function read(txt) { // « Bbm7 », « F♯dim7 »…
  const m = /^([A-G][#b]?)(.*)$/.exec(txt.replace(/♯/g, '#').replace(/♭/g, 'b')); if (!m) return null;
  const k = Object.keys(Q).find(k => k.toLowerCase() === m[2].toLowerCase() && (k[0] !== 'm' || k[0] === m[2][0])); return k == null ? null : chord(pcOf(m[1]), k);
}
export function position(c, f) {
  const s = Q[c.k].s[f]; let b = mod(c.root - FROOT[f]); if (b + Math.min(...s.filter(x => x != null)) < 0) b += 12;
  const o = !b && OPENS[f + '|' + c.k], g = o ? parse(o) : s.map(x => x == null ? null : x + b);
  return { f, b, g, root: g[RSTR[f]], fingers: fingers(g) };
}
export const positions = c => ORD.map(f => position(c, f)).sort((a, b) => a.b - b.b);
export function easiest(c) { // positions, de la plus courante à la plus rare
  const w = p => p.b === 0 ? 0 : (p.f === 'E' || p.f === 'A' ? 10 : p.f === 'C' && c.iv.length > 4 ? 9 : p.f === 'G' ? 45 : 30) + p.b;
  return positions(c).sort((a, b) => w(a) - w(b));
}
export function fingers(g) {
  const N = g.map((f, s) => ({ f, s })).filter(p => p.f > 0).sort((a, b) => a.f - b.f || a.s - b.s), r = Array(6).fill(0); if (!N.length) return r;
  const lo = N[0].f, low = N.filter(p => p.f === lo), hi = N.filter(p => p.f > lo), open = g.includes(0);
  if (hi.length > 3 && hi.every(x => x.f === hi[0].f)) { low.forEach(p => r[p.s] = 1); hi.forEach(p => r[p.s] = 3); return r } // petit barré d'annulaire
  if (low.length > 1 && hi.length && (!open || N.length > 4)) {
    low.forEach(p => r[p.s] = 1);
    let n = Math.max(2, Math.min(1 + hi[0].f - lo, 5 - hi.length)); hi.forEach(p => r[p.s] = n++);
  } else { let n = 1; N.forEach((p, i) => { if (i && !open) n = Math.max(n, Math.min(1 + p.f - lo, 5 - (N.length - i))); r[p.s] = n++ }) }
  return r;
}
const mid = g => { const a = g.filter(x => x != null); return (Math.min(...a) + Math.max(...a)) / 2 };
export function next(c, p) { // l'accord suivant, dans la forme la plus proche de la main
  const [d, k, why] = Q[c.k].to; let rn;
  if (d === 0) rn = c.rn; else if (d !== 1) { const l = LET[(LET.indexOf(c.rn[0]) + (d === 5 ? 3 : 4)) % 7]; let a = mod(c.root + d - pcOf(l)); if (a > 6) a -= 12; if (Math.abs(a) < 2) rn = l + (a > 0 ? '#' : a < 0 ? 'b' : '') }
  const n = chord(mod(c.root + d), k, rn);
  const near = x => Math.abs(mid(x.g) - mid(p.g)), all = ORD.flatMap(f => { const x = position(n, f); return x.b + 12 <= 12 ? [x, { ...x, b: 12, g: Q[k].s[f].map(o => o == null ? null : o + 12), root: x.root + 12 }].map(y => ({ ...y, fingers: fingers(y.g) })) : [x] });
  return { c: n, why, p: d === 0 ? all.filter(x => x.f === p.f).sort((a, b) => near(a) - near(b))[0] : all.sort((a, b) => near(a) - near(b))[0] };
}
export function moves(c, n) { // où vont les deux notes qui comptent
  return [c.iv[1], c.iv[3] || c.iv[2]].map(iv => {
    const pc = mod(c.root + iv[0]), to = n.iv.map(x => { let d = mod(n.root + x[0] - pc); if (d > 5) d -= 12; return { d, x } }).sort((a, b) => Math.abs(a.d) - Math.abs(b.d) || a.d - b.d)[0], a = Math.abs(to.d);
    return `${spell(c, iv)} (${iv[2]}) ` + (a ? `${to.d < 0 ? 'descend' : 'monte'} ${a === 1 ? 'd’un demi-ton' : a === 2 ? 'd’un ton' : `de ${a} demi-tons`} sur ${spell(n, to.x)}, ${DEG[to.x[2]]}` : `reste et devient ${DEG[to.x[2]]}`);
  });
}
