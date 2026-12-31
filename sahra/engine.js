/* قوانين اللعبة. الحالة كاملة عند الهاتف اللي دار اللعبة. seat 0 = هو، 1 = لاخر.
   كل 3 خطوات: زوج تحديات ومن بعد لعبة صغيرة (guess ولا race). النقاط كيف كيف في كل المستويات، والتفويت ما ينقص والو. */
globalThis.Game = {
  MINI: 20,
  shuffle(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  create: (name, man, len) => ({ ph: 'lobby', names: [name, ''], man: [man, !man], guest: null, len, lvl: 0, votes: [null, null], decks: LEVELS.map(() => []), pairs: [], card: 0, turn: 0, n: 0, i: 0, to: 0, size: 0, kind: 'do', dbl: false, minis: 0, who: 0, score: [0, 0], last: null, end: 0, stayed: false, pay: 0, tie: false, env: [], gift: null }),
  bump(S) { S.end = 0; S.votes = [null, null]; S.n++; },
  gate(S, lvl) { S.ph = 'gate'; S.to = lvl; Game.bump(S); },
  join(S, id, name) { S.guest = id; S.names[1] = name; if (S.ph === 'lobby') Game.gate(S, 0); },
  pull(deck, size, last) { if (!deck.length) { deck.push(...Game.shuffle(size)); if (deck.at(-1) === last) deck.reverse(); } return deck.pop(); },
  draw(S) { S.card = S.kind === 'guess' ? Game.pull(S.pairs, PAIRS.length, S.card) : Game.pull(S.decks[S.lvl], LEVELS[S.lvl].cards.length, S.card); Game.bump(S); },
  start(S, size) { S.ph = 'play'; S.i = 0; S.size = size; Game.step(S); },
  step(S) {
    if (S.i % 3 < 2) { S.kind = 'do'; S.dbl = Math.random() < .2; return Game.draw(S); }
    S.kind = S.minis % 2 ? 'race' : 'guess'; S.dbl = false;
    if (S.kind === 'guess') { S.who = (S.minis / 2) % 2; Game.draw(S); } else { S.wait = 2000 + Math.floor(Math.random() * 4000); Game.bump(S); }
    S.minis++;
  },
  next(S) {
    if (++S.i < S.size) return Game.step(S);
    S.lvl === LEVELS.length - 1 ? Game.finish(S) : Game.gate(S, S.lvl + 1);
  },
  finish(S) {
    const [a, b] = S.score; S.ph = 'end'; S.tie = a === b; S.gift = null;
    S.pay = S.tie ? Math.floor(Math.random() * 2) : a > b ? 1 : 0; S.env = Game.shuffle(GIFTS.length).slice(0, 3); Game.bump(S);
  },
  give(S, seat, p) { if (seat !== null) S.score[seat] += p; S.last = { seat, p }; },
  /* n يحمي من ضغطة قديمة وصلت موخرة. يرجع true إذا تبدلت الحالة. */
  act(S, seat, m, now = Date.now()) {
    if (m.a === 'stop' && ['gate', 'play'].includes(S.ph)) { Game.finish(S); return true; }
    if (m.n !== S.n) return false;
    if (S.ph === 'end') {
      if (m.a === 'again') { Object.assign(S, { score: [0, 0], last: null, stayed: false }); Game.gate(S, 0); return true; }
      if (m.a === 'open' && S.gift === null && (S.tie || seat !== S.pay) && [0, 1, 2].includes(m.x)) { S.gift = S.env[m.x]; return true; }
      return false;
    }
    if (S.ph === 'gate') {
      if (m.a !== 'vote' || S.votes[seat] !== null || typeof m.x !== 'boolean') return false;
      S.votes[seat] = m.x;
      if (S.votes.includes(null)) return true;
      const yes = S.votes[0] && S.votes[1];
      if (!yes && S.to === 0) { Game.finish(S); return true; }
      S.stayed = !yes; if (yes) S.lvl = S.to;
      Game.start(S, yes ? S.len : 6); return true;
    }
    if (S.ph !== 'play') return false;
    if (S.kind === 'result') { if (m.a !== 'go') return false; Game.next(S); return true; }
    if (S.kind === 'rate') {
      if (m.a !== 'rate' || seat === S.turn || ![1, 2, 3].includes(m.x)) return false;
      Game.give(S, S.turn, m.x * (S.dbl ? 20 : 10)); S.turn = 1 - S.turn; S.stayed = false; Game.next(S); return true;
    }
    if (m.a === 'skip') { S.kind === 'race' ? Game.next(S) : Game.draw(S); return true; }
    if (S.kind === 'do') {
      if (seat !== S.turn) return false;
      const sec = LEVELS[S.lvl].cards[S.card][1];
      if (m.a === 'time' && sec && !S.end) { S.end = now + sec * 1000; return true; }
      if (m.a === 'done') { S.kind = 'rate'; Game.bump(S); return true; }
      return false;
    }
    // guess: 0 ولا 1. race: الوقت بالميلي ثانية، و-1 إذا ضغط قبل الوقت
    if (m.a !== 'pick' || S.votes[seat] !== null || !Number.isInteger(m.x) || m.x < -1 || (S.kind === 'guess' && ![0, 1].includes(m.x))) return false;
    S.votes[seat] = m.x;
    if (S.votes.includes(null)) return true;
    const p = S.votes, t = p.map(x => x < 0 ? Infinity : x);
    const win = S.kind === 'guess' ? (p[0] === p[1] ? 1 - S.who : S.who) : t[0] === t[1] ? null : t[0] < t[1] ? 0 : 1;
    Game.give(S, win, Game.MINI); S.was = S.kind; S.picks = [...p]; S.kind = 'result'; Game.bump(S); return true;
  },
  /* واش يروح للهاتف لاخر: يعرف بلي كاين جواب، ما يعرفش واش هو. */
  view(S, now = Date.now()) {
    const { ph, names, man, guest, lvl, to, card, turn, n, i, size, kind, dbl, who, score, last, stayed, pay, tie, gift, wait } = S;
    return { ph, names, man, guest, lvl, to, card, turn, n, i, size, kind, dbl, who, score, last, stayed, pay, tie, gift, wait, voted: S.votes.map(x => x !== null), rem: S.end ? Math.max(0, S.end - now) : null, ...(kind === 'result' && { was: S.was, picks: S.picks }) };
  },
  gender: (t, man) => t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => man ? m : f),
  text: (lvl, card, man) => Game.gender(LEVELS[lvl].cards[card][0], man),
};
