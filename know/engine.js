/* قوانين اللعبة. الحالة كاملة عند الهاتف اللي دار اللعبة. seat 0 = هو، 1 = لاخر.
   sub = اللي يجاوب على روحو، ولاخر يخمن. */
globalThis.Game = {
  ROUNDS: 12,
  rnd: n => Math.floor(Math.random() * n),
  create: (name, man) => ({ ph: 'lobby', names: [name, ''], man: [man, !man], guest: null, score: [0, 0], deck: [], round: 0, sub: 0, q: 0, picks: [null, null], reqs: [], req: null, n: 0 }),
  join(S, id, name) { S.guest = id; S.names[1] = name; if (S.ph === 'lobby') { S.ph = 'rules'; S.n++; } },
  ask(S) {
    if (!S.deck.length) { S.deck = QUESTIONS.map((_, i) => i); for (let i = S.deck.length - 1; i > 0; i--) { const j = Game.rnd(i + 1); [S.deck[i], S.deck[j]] = [S.deck[j], S.deck[i]]; } }
    S.q = S.deck.pop(); S.picks = [null, null]; S.reqs = []; S.req = null; S.ph = 'ask'; S.n++;
  },
  next(S) { if (++S.round === Game.ROUNDS) { S.ph = 'end'; S.n++; } else { S.sub = 1 - S.sub; Game.ask(S); } },
  /* n يحمي من ضغطة قديمة وصلت موخرة. يرجع true إذا تبدلت الحالة. */
  act(S, seat, m) {
    const on = ['rules', 'ask', 'show', 'pay'].includes(S.ph), sub = seat === S.sub;
    if (m.a === 'stop' && on) { S.ph = 'end'; S.n++; return true; }
    if (m.n !== S.n) return false;
    if (S.ph === 'rules' && m.a === 'go') { Game.ask(S); return true; }
    if (S.ph === 'end' && m.a === 'again') { S.score = [0, 0]; S.round = 0; S.sub = 1 - S.sub; Game.ask(S); return true; }
    if (S.ph === 'ask' && m.a === 'skip') { Game.ask(S); return true; }
    if (S.ph === 'ask' && m.a === 'pick' && S.picks[seat] === null && [0, 1, 2, 3].includes(m.i)) {
      S.picks[seat] = m.i;
      if (S.picks.includes(null)) return true;
      S.ph = 'show'; S.n++;
      if (S.picks[0] === S.picks[1]) S.score[1 - S.sub]++;
      else S.reqs = REQUESTS.map(g => Game.rnd(g.length));
      return true;
    }
    if (S.ph === 'show' && m.a === 'req' && sub && S.reqs.length && [0, 1, 2].includes(m.i)) { S.req = m.i; S.ph = 'pay'; S.n++; return true; }
    if ((S.ph === 'show' && m.a === 'next' && (sub || !S.reqs.length)) || (S.ph === 'pay' && (m.a === 'skip' || (m.a === 'done' && sub)))) { Game.next(S); return true; }
    return false;
  },
  /* واش يروح للهاتف لاخر: الأجوبة ما يخرجو غير كي يجاوبو في زوج. */
  view: S => { const { deck, picks, ...x } = S; return { ...x, done: picks.map(p => p !== null), picks: ['show', 'pay'].includes(S.ph) ? picks : null }; },
  text: (s, man) => s.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => man ? m : f),
};
