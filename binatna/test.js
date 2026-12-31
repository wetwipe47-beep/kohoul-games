require('./cards.js'); require('./engine.js');
const a = require('assert'), G = Game, clean = t => { for (const m of [true, false]) a(!/[\[\]|]/.test(G.text(t, m)), t); };
LEVELS.forEach(L => { L.quiz.forEach(q => { clean(q[0]); clean(q[1]); a.equal(new Set(q[2]).size, 4); }); L.write.flat().forEach(clean); L.say.forEach(clean); L.dares.forEach(d => { clean(d[0]); a(!d[2] || LIMITS[d[2]], d[0]); }); a(L.quiz.length >= 5 && L.dares.filter(d => !d[2]).length >= 6, L.name); }); GIFTS.forEach(clean);
const mk = (len = 12, x0 = {}, x1 = {}) => { const S = G.create('أ', true, len, [2, 0]); G.join(S, 'g', 'ب', [1, 3]); G.act(S, 0, { a: 'set', n: S.n, ...x0 }); G.act(S, 1, { a: 'set', n: S.n, ...x1 }); return S; };
const act = (S, s, x, v) => G.act(S, s, { a: x, n: S.n, x: v });
// دالة كاملة. right: التخمين صحيح
const round = (S, right = true) => {
  const i = S.i, l = S.lvl, t = () => S.turn, o = () => 1 - S.turn; let g = 0;
  while (S.ph === 'play' && S.i === i && S.lvl === l) { a(++g < 20, S.kind);
    const f = { quiz: () => { act(S, t(), 'pick', 1); act(S, o(), 'pick', right ? 1 : 2); }, write: () => { act(S, 0, 'pick', 'س'); act(S, 1, 'pick', 'ص'); }, judge: () => act(S, o(), 'judge', right), right: () => act(S, 0, 'go'), spun: () => act(S, 1, 'go'), offer: () => act(S, o(), 'choose', 2), do: () => act(S, t(), 'done'), rate: () => act(S, o(), 'rate', 1), td: () => act(S, t(), 'td', false), wheel: () => act(S, t(), 'spin') }[S.kind];
    a(f, S.kind); f(); } };
let S = mk(); a.deepEqual(S.wins, [2, 3]); a.equal(S.kind, 'quiz'); a(!act(S, 0, 'pick', 7));
// التخمين الغالط يفتح تحدي يختارو لاخر، وما يبانش للي يديرو
act(S, S.turn, 'joker'); a.equal(S.jok[S.turn], 0); act(S, 0, 'pick', 1); a(!JSON.stringify(G.view(S, 1)).includes('"p"')); act(S, 1, 'pick', 2);
a.equal(S.kind, 'offer'); a.equal(G.view(S, S.turn).offer, null); a.equal(G.view(S, 1 - S.turn).offer.length, 3); a.equal(G.view(S, 0).score, null); a(!('lim' in G.view(S, 0)) && !('own' in G.view(S, 0)));
a(!act(S, S.turn, 'choose', 0)); act(S, 1 - S.turn, 'choose', 0); a.equal(S.kind, 'do');
// التفويت: لأي واحد، بلا عقوبة، والجوكر يرجع
let sc = [...S.score], tn = S.turn; act(S, tn, 'skip'); a.equal(S.kind, 'offer'); a.equal(S.ok, null); a.equal(S.turn, tn); a.equal(S.jok[tn], 1); a.deepEqual(S.score, sc);
act(S, 1 - tn, 'choose', 1); act(S, 1 - tn, 'skip'); a.equal(S.kind, 'offer'); act(S, 1 - tn, 'choose', 1); act(S, tn, 'done'); a(!act(S, tn, 'rate', 3)); act(S, 1 - tn, 'rate', 3); a.equal(S.score[tn], 30);
// الحبس من أي واحد في أي وقت، والرجوع بزوج
a(G.act(S, 1, { a: 'stop', n: -1 })); a.equal(S.ph, 'pause'); act(S, 0, 'resume'); a.equal(S.ph, 'pause'); act(S, 1, 'resume'); a.equal(S.ph, 'play');
// الحدود: حد واحد من أي هاتف يكفي، حتى مع تحديات كامل
for (const [p, q] of [[{ lim: Object.keys(LIMITS) }, {}], [{}, { lim: Object.keys(LIMITS) }]]) for (let l = 0; l < 5; l++) { S = mk(12, p, q); S.lvl = l; for (let r = 0; r < 60; r++) { G.offer(S); a.equal(S.offer.length, 3); S.offer.forEach(x => a(!LEVELS[l].dares[x.i][2])); } }
// المستوى: واحد ما يكفيش
S = mk(6); while (S.ph === 'play') round(S); a.equal(S.ph, 'gate'); a(G.view(S, 1).score); act(S, 0, 'vote', true); act(S, 1, 'vote', false); a.equal(S.lvl, 0); a(S.stayed); let c = 0; while (S.ph === 'play') { round(S); c++; } a.equal(c, 4);
// تحديات وأسئلة سرية
S = mk(12, { d: ['سر [أ|ب]', ''], q: ['سؤالي'] }); S.lvl = 3; S.turn = 1; G.offer(S); a.equal(S.offer[2].t, 'سر  أ ب'); act(S, 0, 'choose', 2); a.equal(S.own.d[0].length, 0); S.turn = 1; G.say(S); a.equal(S.card.t, 'سؤالي'); S.turn = 0; G.say(S); a(!S.card.own);
// السرقة ما تنزلش تحت الصفر
for (let k = 0; k < 40; k++) { S = mk(); S.kind = 'wheel'; S.score = [0, 10]; S.turn = 0; act(S, 0, 'spin'); a(S.score[1] >= 0); }
// لعبة كاملة بكل طول، ومرات بزاف
for (let k = 0; k < 60; k++) { S = mk([6, 12, 18][k % 3]); let r = 0; while (S.ph !== 'end') { if (S.ph === 'gate') { act(S, 0, 'vote', true); act(S, 1, 'vote', true); } else { S = JSON.parse(JSON.stringify(S)); round(S, k % 2 === 0); r++; } } a(r > S.len * 2.5, r); a.equal(S.lvl, 4);
  if (!S.tie) a.equal(S.wins[0] + S.wins[1], 6); act(S, 0, 'go'); if (!S.tie) a(!act(S, S.pay, 'open', 0)); a(act(S, 1 - S.pay, 'open', 0)); act(S, 0, 'go'); act(S, 0, 'go'); a.equal(S.step, 3); act(S, 1, 'again'); a.equal(S.ph, 'setup'); a.equal(S.lim[0], null); if (k < 6) console.log(S.len, 'دالات', r); }
console.log('ok');
