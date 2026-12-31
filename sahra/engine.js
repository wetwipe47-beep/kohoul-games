/* قوانين اللعبة. الحالة كاملة عند الهاتف اللي دار اللعبة. seat 0 = هو، 1 = لاخر. */
globalThis.Game = {
  SET: 6,
  shuffle(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  create: (name, man) => ({ ph: 'lobby', names: [name, ''], man: [man, !man], guest: null, lvl: 0, votes: [null, null], decks: LEVELS.map(() => []), card: 0, turn: 0, n: 0, left: 0, done: 0, end: 0, stayed: false }),
  gate(S, lvl) { S.ph = 'gate'; S.to = lvl; S.votes = [null, null]; S.end = 0; S.n++; },
  join(S, id, name) { S.guest = id; S.names[1] = name; if (S.ph === 'lobby') Game.gate(S, 0); },
  draw(S) {
    const d = S.decks[S.lvl], last = S.card;
    if (!d.length) { d.push(...Game.shuffle(LEVELS[S.lvl].cards.length)); if (d.at(-1) === last) d.reverse(); }
    S.card = d.pop(); S.end = 0; S.n++;
  },
  /* n يحمي من ضغطة قديمة وصلت موخرة. يرجع true إذا تبدلت الحالة. */
  act(S, seat, m, now = Date.now()) {
    if (m.a === 'stop' && ['gate', 'play'].includes(S.ph)) { S.ph = 'end'; S.end = 0; S.n++; return true; }
    if (m.n !== S.n) return false;
    if (S.ph === 'end' && m.a === 'again') { S.done = 0; S.stayed = false; Game.gate(S, 0); return true; }
    if (S.ph === 'gate' && m.a === 'vote' && S.votes[seat] === null && typeof m.yes === 'boolean') {
      S.votes[seat] = m.yes;
      if (S.votes.includes(null)) return true;
      const yes = S.votes[0] && S.votes[1];
      if (!yes && S.to === 0) { S.ph = 'end'; S.n++; return true; }
      S.stayed = !yes; if (yes) S.lvl = S.to;
      S.votes = [null, null]; S.ph = 'play'; S.left = Game.SET; Game.draw(S); return true;
    }
    if (S.ph !== 'play') return false;
    if (m.a === 'skip') { Game.draw(S); return true; }
    if (seat !== S.turn) return false;
    const sec = LEVELS[S.lvl].cards[S.card][1];
    if (m.a === 'time' && sec && !S.end) { S.end = now + sec * 1000; return true; }
    if (m.a === 'done') {
      S.done++; S.left--; S.turn = 1 - S.turn; S.stayed = false;
      if (S.left) Game.draw(S);
      else if (S.lvl === LEVELS.length - 1) { S.ph = 'end'; S.end = 0; S.n++; }
      else Game.gate(S, S.lvl + 1);
      return true;
    }
    return false;
  },
  /* واش يروح للهاتف لاخر: يعرف بلي كاين جواب، ما يعرفش واش هو. */
  view: (S, now = Date.now()) => ({ ph: S.ph, names: S.names, man: S.man, guest: S.guest, lvl: S.lvl, to: S.to, voted: S.votes.map(x => x !== null), card: S.card, turn: S.turn, n: S.n, left: S.left, done: S.done, stayed: S.stayed, rem: S.end ? Math.max(0, S.end - now) : null }),
  text: (lvl, card, man) => LEVELS[lvl].cards[card][0].replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => man ? m : f),
};
