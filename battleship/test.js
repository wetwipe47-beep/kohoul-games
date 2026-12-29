const assert = require('assert'), E = require('./engine.js');
for (const size of [10, 15, 20]) for (let i = 0; i < 200; i++) assert(E.fleetOk(E.randomFleet(size), size));
const row = E.FLEETS[10].map((len, r) => ({ len, r, c: 0, v: false }));
assert(!E.fleetOk(row.map(s => ({ ...s, r: 0 })), 10), 'overlap');
assert(!E.fleetOk(row.map(s => ({ ...s, c: 8 })), 10), 'outside');
assert(!E.fleetOk(row.map(s => ({ ...s, len: 1 })), 10), 'lengths');
assert.equal(E.cellName(16, 10), 'G2');
const moved = E.nearest(row, 0, { len: 5, v: true, r: 9, c: 0 }, 10);
assert(E.fleetOk([moved, ...row.slice(1)], 10));

const S = E.newGame(10, 2);
assert(E.join(S, 'a', 'A') && !E.join(S, 'a', 'A') && E.join(S, 'b', 'B') && !E.join(S, 'c', 'C'));
E.toPlace(S); assert(E.place(S, 0, row) && !E.place(S, 0, row)); assert.equal(S.ph, 'place');
E.place(S, 1, row, () => 0); assert.equal(S.ph, 'play'); assert.equal(S.turn, 0);
assert(!JSON.stringify(E.view(S)).includes('"r":'), 'positions leaked');
assert(!E.shoot(S, 1, 0, 0) && !E.shoot(S, 0, 0, 5) && !E.shoot(S, 0, 1, 100) && !E.shoot(S, 0, 1, 1.5));
const targets = row.flatMap(s => E.cellsOf(s, 10));
targets.forEach((c, i) => {
  assert(E.shoot(S, 0, 1, c)); assert(!E.shoot(S, 0, 1, 99));
  if (i === 0) assert.equal(S.last.res, 'hit');
  if (i === 4) { assert.equal(S.last.res, 'sunk'); assert.equal(E.view(S).sides[1].ships.length, 1); }
  if (S.ph === 'play') { assert(E.shoot(S, 1, 0, 99 - i)); assert.equal(S.last.res, 'miss'); if (!i) { S.turn = 1; assert(!E.shoot(S, 1, 0, 99), 'same cell'); S.turn = 0; } }
});
assert.equal(S.ph, 'end'); assert.equal(S.win, 0); assert(S.last.dead);
E.toPlace(S); assert.equal(S.g, 2); assert.equal(S.sides[1].shots.length, 0);

const T = E.newGame(15, 3); ['a', 'b', 'c'].forEach(x => E.join(T, x, x)); E.toPlace(T);
for (const t of [0, 1, 2]) E.place(T, t, E.randomFleet(15), () => 0);
E.shoot(T, 0, 2, 0); assert.equal(T.turn, 1); E.drop(T, 1); assert.equal(T.turn, 2); assert(!E.shoot(T, 2, 1, 0));
E.shoot(T, 2, 0, 0); assert.equal(T.turn, 0); E.drop(T, 2); assert.equal(T.win, 0);
const L = E.newGame(10, 3); ['a', 'b', 'c'].forEach(x => E.join(L, x, x)); E.toPlace(L); E.place(L, 0, row); E.place(L, 1, row); E.drop(L, 2); assert.equal(L.ph, 'play');
console.log('ok');
