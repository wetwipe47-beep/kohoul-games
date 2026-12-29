// node test.js : rules and question bank
const assert = require('assert'); require('./engine.js'); require('./questions.js');
const E = Engine;
for (const q of QUESTIONS) { assert(q.length === 5 && new Set(q).size === 5, q[0]); assert(q.every(x => x.length < 80)); }
assert.equal(new Set(QUESTIONS.map(q => q[0])).size, QUESTIONS.length);
for (let g = 0; g < 3000; g++) {
  const nT = 2 + g % 3, mode = g % 2 ? 'solo' : 'multi', s = E.create(mode, ['a', 'b', 'c', 'd'].slice(0, mode === 'solo' ? nT : 4));
  let now = 0;
  if (mode === 'multi') { assert(!E.start(s, QUESTIONS, 5, 0)); for (let i = 0; i < nT * 2; i++) E.act(s, 'p' + i, { a: 'join', name: 'n' + i, team: 3 - i % nT }, 0); }
  assert(E.start(s, E.shuffle(QUESTIONS), 5, now)); assert.equal(s.teams.length, nT);
  let guard = 0;
  while (s.phase !== 'end') {
    assert(guard++ < 500); now += 100;
    const v = E.view(s, now), before = s.teams.map(t => t.score), sum = before.reduce((a, b) => a + b);
    if (s.phase === 'question') { assert.equal(v.q.right, null); assert(!('correct' in (Object.values(v.players)[0] || {}))); }
    if (s.phase === 'chest') assert(v.chests.every(c => c.by !== null || !c.kind));
    if (Math.random() < .15 && s.deadline) { now = s.deadline; E.tick(s, now); }
    else if (s.phase === 'ready') E.act(s, 'x', { a: 'ready', step: s.step }, now);
    else if (s.phase === 'question') { const id = 'p' + Math.floor(Math.random() * nT * 2); E.act(s, id, { a: 'answer', qn: s.qn, choice: Math.floor(Math.random() * 5) }, now); }
    else if (s.phase === 'chest') { const by = s.answers[s.cur].by, st = s.step; if (mode === 'multi') { E.act(s, 'stranger', { a: 'open', i: 0, step: st }, now); assert.equal(s.step, st); } E.act(s, by, { a: 'open', i: Math.floor(Math.random() * 9), step: st }, now); }
    else if (s.phase === 'victim') E.act(s, s.answers[s.cur].by, { a: 'victim', team: Math.floor(Math.random() * 5), step: s.step }, now);
    else { now = s.deadline; E.tick(s, now); }
    assert(s.teams.every(t => t.score >= 0 && Number.isInteger(t.score)));
    if (s.ev?.kind === 'steal') assert.equal(s.teams.reduce((a, t) => a + t.score, 0), sum); // stealing only moves points
  }
}
console.log('ok', QUESTIONS.length, 'questions');
