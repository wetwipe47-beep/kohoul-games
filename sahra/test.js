require('./cards.js'); require('./engine.js');
const a = require('assert'), G = Game;
LEVELS.forEach((l, i) => l.cards.forEach((c, k) => [true, false].forEach(m => a(!/[\[\]|]/.test(G.text(i, k, m)), c[0]))));
const S = G.create('أ', true), act = (s, x, y) => G.act(S, s, { a: x, n: S.n, ...y });
G.join(S, 'g', 'ب'); a.equal(S.ph, 'gate');
act(0, 'vote', { yes: true }); a.equal(S.ph, 'gate'); a(!act(0, 'vote', { yes: true }), 'واحد ما يصوتش على زوج');
a(!JSON.stringify(G.view(S)).includes('votes')); act(1, 'vote', { yes: true }); a.equal(S.ph, 'play');
const old = S.n; act(1, 'skip'); a.equal(S.turn, 0); a(!G.act(S, 0, { a: 'done', n: old }), 'ضغطة قديمة'); a(!act(1, 'done'), 'ماشي دالتو');
const set = () => { for (let i = 0; i < G.SET; i++) a(act(S.turn, 'done')); };
set(); a.equal(S.ph, 'gate'); a.equal(S.to, 1);
act(0, 'vote', { yes: true }); act(1, 'vote', { yes: false }); a.equal(S.lvl, 0, 'لازم في زوج'); a(S.stayed);
for (let l = 1; l < LEVELS.length; l++) { set(); act(0, 'vote', { yes: true }); act(1, 'vote', { yes: true }); a.equal(S.lvl, l); }
set(); a.equal(S.ph, 'end'); act(1, 'again'); a.equal(S.to, 0); a(G.act(S, 1, { a: 'stop' })); a.equal(S.ph, 'end');
act(0, 'again'); act(0, 'vote', { yes: false }); act(1, 'vote', { yes: true }); a.equal(S.ph, 'end');
console.log('ok');
