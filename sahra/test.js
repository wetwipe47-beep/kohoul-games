require('./cards.js'); require('./engine.js');
const a = require('assert'), G = Game;
for (const m of [true, false]) { LEVELS.forEach((l, i) => l.cards.forEach((c, k) => a(!/[\[\]|]/.test(G.text(i, k, m)), c[0]))); GIFTS.forEach(g => a(!/[\[\]|]/.test(G.gender(g, m)), g)); }
LEVELS.forEach(l => a(l.cards.length >= 12)); a(PAIRS.length >= 15);
const S = G.create('أ', true, 18), act = (s, x, v) => G.act(S, s, { a: x, n: S.n, x: v });
G.join(S, 'g', 'ب'); act(0, 'vote', true); a.equal(S.ph, 'gate'); a(!act(0, 'vote', true), 'واحد ما يصوتش على زوج');
a(!('votes' in G.view(S)) && !('env' in G.view(S))); act(1, 'vote', true); a.equal(S.ph, 'play');
const old = S.n; act(1, 'skip'); a.equal(S.turn, 0); a.deepEqual(S.score, [0, 0]); a(!G.act(S, 0, { a: 'done', n: old }), 'ضغطة قديمة'); a(!act(1, 'done'), 'ماشي دالتو');
S.dbl = false; act(0, 'done'); a(!act(0, 'rate', 3), 'ما ينقطش روحو'); a(!act(1, 'rate', 9)); act(1, 'rate', 3); a.deepEqual(S.score, [30, 0]);
S.dbl = true; act(1, 'done'); act(0, 'rate', 2); a.deepEqual(S.score, [30, 40]);
a.equal(S.kind, 'guess'); a.equal(S.who, 0); a(!act(0, 'pick', 2)); act(0, 'pick', 1); a(!('picks' in G.view(S)), 'الجواب مخبي'); act(1, 'pick', 1); a.deepEqual(S.score, [30, 60]); a.equal(S.kind, 'result'); act(0, 'go');
const step = () => { if (S.kind === 'do') { act(S.turn, 'done'); act(1 - S.turn, 'rate', 1); } else { act(0, 'pick', 1); act(1, 'pick', 0); act(1, 'go'); } };
step(); step(); a.equal(S.kind, 'race'); let k = [...S.score]; act(0, 'pick', -1); act(1, 'pick', 400); a.equal(S.score[1], k[1] + 20); act(0, 'go');
const level = () => { let c = 0; while (S.ph === 'play') { step(); c++; } return c; };
level(); a.equal(S.to, 1); act(0, 'vote', true); act(1, 'vote', false); a.equal(S.lvl, 0, 'لازم في زوج'); a(S.stayed); a.equal(level(), 6);
for (let l = 1; l < 5; l++) { act(0, 'vote', true); act(1, 'vote', true); a.equal(S.lvl, l); a.equal(level(), 18); }
a.equal(S.ph, 'end'); S.score = [50, 10]; S.ph = 'play'; act(1, 'stop'); a.equal(S.pay, 1); a(!act(1, 'open', 0), 'غير الرابح يفتح'); a(act(0, 'open', 2)); a(!act(0, 'open', 1)); a.equal(S.gift, S.env[2]);
act(1, 'again'); a.deepEqual(S.score, [0, 0]); a.equal(S.to, 0); act(0, 'vote', false); act(1, 'vote', true); a.equal(S.ph, 'end');
console.log('ok');
