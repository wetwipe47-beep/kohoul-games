require('./questions.js'); require('./engine.js');
const a = require('assert'), G = Game;
for (const [x, y, o] of QUESTIONS) { a.equal(new Set(o).size, 4, x); for (const s of [x, y]) for (const m of [true, false]) a(!/[\[\]|ـ]/.test(G.text(s, m)), s); }
const S = G.create('أ', true), act = (s, x, i) => G.act(S, s, { a: x, n: S.n, i });
G.join(S, 'g', 'ب'); a.equal(S.ph, 'rules'); act(1, 'go'); a.equal(S.ph, 'ask'); a.equal(S.sub, 0);
act(0, 'pick', 2); a(!act(0, 'pick', 1), 'جواب واحد برك'); a(!act(1, 'pick', 9)); a.equal(G.view(S).picks, null, 'السر'); a.deepEqual(G.view(S).done, [true, false]); a(!('deck' in G.view(S)));
const old = S.n; act(1, 'pick', 2); a.equal(S.ph, 'show'); a.deepEqual(S.score, [0, 1]); a(!G.act(S, 0, { a: 'next', n: old }), 'ضغطة قديمة');
act(1, 'next'); a.equal(S.sub, 1); const q = S.q; act(0, 'skip'); a.notEqual(S.q, q); a.equal(S.sub, 1); a.equal(S.round, 1);
act(0, 'pick', 0); act(1, 'pick', 3); a.deepEqual(S.score, [0, 1]); a.equal(S.reqs.length, 3);
a(!act(0, 'req', 0), 'اللي غلط ما يختارش'); a(!act(0, 'next')); act(1, 'req', 2); a.equal(S.ph, 'pay'); a(!act(0, 'done')); a(act(0, 'skip'), 'يقدر يفوت'); a.equal(S.round, 2);
const g = [0, 0]; while (S.ph !== 'end') { g[1 - S.sub]++; act(0, 'pick', 1); act(1, 'pick', 1); act(0, 'next'); }
a.deepEqual(g, [5, 5]); a.equal(S.round, G.ROUNDS); a.deepEqual(S.score, [5, 6]);
act(0, 'again'); a.deepEqual(S.score, [0, 0]); a(G.act(S, 1, { a: 'stop' })); a.equal(S.ph, 'end'); a(S.round < G.ROUNDS);
console.log('ok');
