/* قواعد حرب البواخر، بلا شاشة. الحالة S عند هاتف واحد (اللي دار اللعبة)، ولخرين يشوفو view(S) برك.
   الخانة = السطر * القياس + العمود. الباخرة = {len, r, c, v} و v معناها واقفة. */
const FLEETS = { 10: [5, 4, 3, 3, 2], 15: [5, 4, 4, 3, 3, 2, 2], 20: [6, 5, 5, 4, 4, 3, 3, 2, 2] };
const cellsOf = (s, size) => Array.from({ length: s.len }, (_, i) => (s.r + (s.v ? i : 0)) * size + s.c + (s.v ? 0 : i));
const cellName = (i, size) => String.fromCharCode(65 + i % size) + (Math.floor(i / size) + 1);
const inside = (s, size) => Number.isInteger(s.r) && Number.isInteger(s.c) && s.r >= 0 && s.c >= 0 && s.r + (s.v ? s.len : 1) <= size && s.c + (s.v ? 1 : s.len) <= size;

function fleetOk(ships, size) {
  if (!Array.isArray(ships) || ships.length !== FLEETS[size].length) return false;
  if (!ships.every((s, i) => s && s.len === FLEETS[size][i] && inside(s, size))) return false;
  const all = ships.flatMap(s => cellsOf(s, size));
  return new Set(all).size === all.length;
}
// أقرب بلاصة فارغة للبلاصة المطلوبة، ولا null
function nearest(ships, i, want, size) {
  const busy = new Set(ships.filter((_, k) => k !== i).flatMap(s => cellsOf(s, size)));
  let best = null, bd = Infinity;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const s = { ...want, r, c }, d = (r - want.r) ** 2 + (c - want.c) ** 2;
    if (d < bd && inside(s, size) && !cellsOf(s, size).some(x => busy.has(x))) { best = s; bd = d; }
  }
  return best;
}
function randomFleet(size, rnd = Math.random) {
  for (;;) {
    const ships = [];
    for (const len of FLEETS[size]) {
      const s = nearest(ships, -1, { len, v: rnd() < .5, r: Math.floor(rnd() * size), c: Math.floor(rnd() * size) }, size);
      if (!s) break;
      ships.push(s);
    }
    if (fleetOk(ships, size)) return ships;
  }
}

const newGame = (size, count) => ({ g: 1, n: 0, size, count, ph: 'lobby', turn: 0, last: null, win: null, sides: [] });
const sunk = (side, s, size) => cellsOf(s, size).every(x => side.shots.includes(x));
const alive = (S, t) => !S.sides[t].out && S.sides[t].ships.some(s => !sunk(S.sides[t], s, S.size));

function join(S, id, name) {
  if (S.ph !== 'lobby' || S.sides.length >= S.count || S.sides.some(x => x.id === id)) return false;
  S.sides.push({ id, name: String(name || '').trim().slice(0, 16) || 'فريق ' + (S.sides.length + 1), ships: null, shots: [], out: false });
  return true;
}
function toPlace(S) {
  if (S.sides.length < 2 || S.ph !== 'lobby' && S.ph !== 'end') return false;
  S.g += S.ph === 'end'; S.n = 0; S.last = S.win = null; S.ph = 'place';
  for (const x of S.sides) { x.ships = null; x.shots = []; x.out = false; }
  return true;
}
function place(S, t, ships, rnd = Math.random) {
  if (S.ph !== 'place' || !S.sides[t] || S.sides[t].ships || !fleetOk(ships, S.size)) return false;
  S.sides[t].ships = ships.map(({ len, r, c, v }) => ({ len, r, c, v: !!v }));
  startIfReady(S, rnd);
  return true;
}
function startIfReady(S, rnd = Math.random) {
  if (S.sides.every(x => x.ships)) { S.ph = 'play'; S.turn = Math.floor(rnd() * S.sides.length); }
}
function shoot(S, t, to, cell) {
  if (S.ph !== 'play' || S.turn !== t || to === t || !S.sides[to] || !alive(S, to)) return false;
  const e = S.sides[to];
  if (!Number.isInteger(cell) || cell < 0 || cell >= S.size ** 2 || e.shots.includes(cell)) return false;
  e.shots.push(cell);
  const ship = e.ships.find(s => cellsOf(s, S.size).includes(cell));
  S.last = { by: t, to, cell, res: !ship ? 'miss' : sunk(e, ship, S.size) ? 'sunk' : 'hit', len: ship?.len, dead: !alive(S, to) };
  S.n++;
  next(S);
  return true;
}
function next(S) {
  const left = S.sides.map((_, t) => t).filter(t => alive(S, t));
  if (left.length === 1) { S.ph = 'end'; S.win = left[0]; return; }
  do S.turn = (S.turn + 1) % S.sides.length; while (!alive(S, S.turn));
}
// هاتف طاح ولا واحد دخل بالغلط
function drop(S, t) {
  if (!S.sides[t]) return false;
  if (S.ph === 'play') {
    if (!alive(S, t)) return false;
    S.sides[t].out = true; S.n++;
    if (S.turn === t || S.sides.filter((_, i) => alive(S, i)).length === 1) next(S);
    return true;
  }
  if (S.ph === 'end') return false;
  S.sides.splice(t, 1);
  if (S.ph === 'place') { if (S.sides.length < 2) { S.ph = 'lobby'; for (const x of S.sides) x.ships = null; } else startIfReady(S); }
  return true;
}
// واش يتبعث لكامل الهواتف: ما فيه حتى بلاصة تاع باخرة مازال ما غرقتش
const view = S => ({
  g: S.g, n: S.n, size: S.size, count: S.count, ph: S.ph, turn: S.turn, last: S.last, win: S.win,
  sides: S.sides.map(x => {
    const ships = x.ships || [], down = ships.filter(s => sunk(x, s, S.size)), hit = new Set(ships.flatMap(s => cellsOf(s, S.size)));
    return {
      id: x.id, name: x.name, ready: !!x.ships, out: x.out,
      fleet: FLEETS[S.size].map((len, i) => [len, !!x.ships && sunk(x, x.ships[i], S.size)]),
      hits: x.shots.filter(c => hit.has(c)), miss: x.shots.filter(c => !hit.has(c)),
      ships: S.ph === 'end' ? ships : down
    };
  })
});
if (typeof module !== 'undefined') module.exports = { FLEETS, cellsOf, cellName, fleetOk, nearest, randomFleet, newGame, join, toPlace, place, shoot, drop, view, alive };
