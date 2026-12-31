/* قوانين «بيناتنا». الحالة كاملة عند الهاتف اللي دار اللعبة. seat 0 = هو، 1 = لاخر.
   turn = اللي يقدر يربح النقاط في هاد الدالة (يخمن ولا يدير التحدي)، ولاخر يجاوب على روحو، يختار التحدي ويقيّم.
   التفويت والحبس لأي واحد وبلا عقوبة، والمستوى ما يطلع غير بزوج موافقات. */
globalThis.Game = {
  ASK: [.8, .65, .5, .35, .2], GOAL: 20, EXTRA: 4,
  rnd: n => Math.floor(Math.random() * n),
  shuffle(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Game.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  create: (name, man, len, wins) => ({ ph: 'lobby', names: [name, ''], man: [man, !man], guest: null, len, wins: Game.wins(wins), n: 0, ...Game.fresh() }),
  fresh: () => ({ lvl: 0, to: 0, votes: [null, null], res: [false, false], lim: [null, null], own: { q: [[], []], d: [[], []] }, decks: {}, score: [0, 0], jok: [1, 1], pot: 0, i: 0, size: 0, goal: 0, turn: 0, kind: '', card: null, offer: null, x2: false, used: false, dbl: false, asks: 0, said: 0, evs: 0, end: 0, stayed: false, swap: false, w: null, ok: null, back: null, step: 0, pay: 0, tie: false, env: [], gift: null }),
  /* الانتصارات: [الراجل، المرا] */
  wins: w => [0, 1].map(i => Number.isInteger(w?.[i]) && w[i] > 0 && w[i] < 1e4 ? w[i] : 0),
  bump(S) { S.votes = [null, null]; S.end = 0; S.n++; },
  join(S, id, name, wins) { S.guest = id; S.names[1] = name; const b = Game.wins(wins); S.wins = S.wins.map((x, i) => Math.max(x, b[i])); if (S.ph === 'lobby') { S.ph = 'setup'; Game.bump(S); } },
  lines: a => (Array.isArray(a) ? a : []).map(x => String(x).replace(/[\[\]|]/g, ' ').trim().slice(0, 160)).filter(Boolean).slice(0, 30),
  /* k حوايج من الكدسة، بلا تكرار حتى تكمل */
  take(S, key, size, k, ok = () => true) {
    const d = S.decks[key] ??= Game.shuffle(size), out = [];
    while (out.length < k) { const at = d.findIndex(x => ok(x) && !out.includes(x)); if (at < 0) { const add = Game.shuffle(size).filter(x => !d.includes(x) && !out.includes(x) && ok(x)); if (!add.length) break; d.push(...add); } else out.push(d.splice(at, 1)[0]); }
    return out;
  },
  level(S, size, goal) { S.ph = 'play'; S.i = 0; S.pot = 0; S.size = size; S.goal = goal; Game.round(S); },
  round(S) {
    S.card = S.offer = S.w = S.ok = null; S.x2 = S.dbl; S.dbl = S.used = S.swap = false; Game.bump(S);
    if (S.i % 6 === 5) { S.kind = S.evs++ % 2 ? 'td' : 'wheel'; return; }
    // حصة الأسئلة من الدالات تنقص مع كل مستوى
    const r = Game.ASK[S.lvl]; if (Math.floor((S.i + 1) * r) > Math.floor(S.i * r) || (S.lvl === 0 && S.i === 0)) return Game.ask(S);
    Game.offer(S);
  },
  ask(S) {
    const k = ['quiz', 'say', 'quiz', 'write'][S.asks++ % 4], L = LEVELS[S.lvl];
    if (k === 'say') return Game.say(S);
    S.kind = k; S.card = { i: Game.take(S, k + S.lvl, L[k].length, 1)[0] };
  },
  say(S) { const mine = S.own.q[1 - S.turn], L = LEVELS[S.lvl].say; S.kind = 'do'; S.card = mine.length ? { t: mine.shift(), q: true, own: true } : { t: L[Game.take(S, 'say' + S.lvl, L.length, 1)[0]], q: true }; },
  offer(S) {
    const L = LEVELS[S.lvl].dares, no = [...(S.lim[0] || []), ...(S.lim[1] || [])], c = 1 - S.turn;
    S.offer = Game.take(S, 'd' + S.lvl, L.length, 3, i => !no.includes(L[i][2])).map(i => ({ i, t: L[i][0], s: L[i][1] || 0 }));
    if (S.lvl > 2 && S.own.d[c].length) { const x = S.offer.pop(); S.decks['d' + S.lvl].push(x.i); S.offer.push({ t: S.own.d[c][0], s: 0, own: true }); }
    S.kind = 'offer'; S.card = S.ok = null;
  },
  next(S) {
    S.turn = 1 - S.turn; S.stayed = false;
    if (++S.i < S.size && S.pot < S.goal) return Game.round(S);
    if (S.lvl === LEVELS.length - 1) return Game.finish(S);
    S.ph = 'gate'; S.to = S.lvl + 1; Game.bump(S);
  },
  give(S, seat, p) { S.score[seat] += p; S.pot += p; },
  finish(S) {
    const [a, b] = S.score; S.ph = 'end'; S.step = 0; S.tie = a === b; S.gift = null; S.own = { q: [[], []], d: [[], []] };
    S.pay = S.tie ? Game.rnd(2) : a > b ? 1 : 0; S.env = Game.shuffle(GIFTS.length).slice(0, 3);
    if (!S.tie) S.wins[S.man[1 - S.pay] ? 0 : 1]++;
    Game.bump(S);
  },
  /* n يحمي من ضغطة قديمة وصلت موخرة. يرجع true إذا تبدلت الحالة. */
  act(S, seat, m, now = Date.now()) {
    const o = 1 - seat, mine = seat === S.turn, k = S.kind;
    if (m.a === 'stop') { if (!['play', 'gate'].includes(S.ph)) return false; S.back = S.ph; S.ph = 'pause'; S.res = [false, false]; S.end = 0; S.n++; return true; }
    if (m.n !== S.n) return false;
    if (S.ph === 'setup') {
      if (m.a !== 'set' || S.lim[seat]) return false;
      S.lim[seat] = Object.keys(LIMITS).filter(x => Array.isArray(m.lim) && m.lim.includes(x)); S.own.q[seat] = Game.lines(m.q); S.own.d[seat] = Game.lines(m.d);
      if (S.lim[0] && S.lim[1]) Game.level(S, S.len, S.len * Game.GOAL);
      return true;
    }
    if (S.ph === 'pause') {
      if (m.a === 'finish') { Game.finish(S); return true; }
      if (m.a !== 'resume' || S.res[seat]) return false;
      S.res[seat] = true; if (S.res[o]) { S.ph = S.back; S.n++; } return true;
    }
    if (S.ph === 'gate') {
      if (m.a !== 'vote' || S.votes[seat] !== null || typeof m.x !== 'boolean') return false;
      S.votes[seat] = m.x; if (S.votes.includes(null)) return true;
      if (S.votes[0] && S.votes[1]) { S.lvl = S.to; Game.level(S, S.len, S.len * Game.GOAL); } else { Game.level(S, Game.EXTRA, Infinity); S.stayed = true; }
      return true;
    }
    if (S.ph === 'end') {
      if (m.a === 'open' && S.step === 1 && S.gift === null && (S.tie || seat !== S.pay) && [0, 1, 2].includes(m.x)) { S.gift = S.env[m.x]; return true; }
      if (m.a === 'go' && S.step < 3 && (S.step !== 1 || S.gift !== null)) { S.step += S.step === 0 && !S.score[0] && !S.score[1] ? 2 : 1; S.n++; return true; }
      if (m.a === 'again' && S.step === 3) { Object.assign(S, Game.fresh(), { ph: 'setup' }); S.n++; return true; }
      return false;
    }
    if (S.ph !== 'play') return false;
    if (m.a === 'skip') {
      if (S.used) { S.jok[S.turn]++; S.used = S.x2 = false; }
      if (k === 'do' && !S.card.q) { Game.offer(S); S.swap = true; Game.bump(S); } else if (['quiz', 'write', 'judge', 'offer', 'do', 'td', 'wheel'].includes(k)) Game.next(S); else return false;
      return true;
    }
    if (m.a === 'joker') { if (!mine || S.x2 || !S.jok[seat] || !['quiz', 'write', 'do'].includes(k) || S.votes[seat] !== null) return false; S.jok[seat]--; S.x2 = S.used = true; return true; }
    if (k === 'quiz' || k === 'write') {
      const t = k === 'write' ? String(m.x ?? '').trim().slice(0, 80) : m.x;
      if (m.a !== 'pick' || S.votes[seat] !== null || (k === 'write' ? !t : ![0, 1, 2, 3].includes(t))) return false;
      S.votes[seat] = t; if (S.votes.includes(null)) return true;
      S.card.p = [...S.votes]; S.card.k = k;
      if (k === 'write') { S.kind = 'judge'; Game.bump(S); } else Game.settle(S, S.card.p[0] === S.card.p[1]);
      return true;
    }
    if (k === 'judge') { if (m.a !== 'judge' || mine || typeof m.x !== 'boolean') return false; Game.settle(S, m.x); return true; }
    if (k === 'right' || k === 'spun') { if (m.a !== 'go') return false; Game.next(S); return true; }
    if (k === 'offer') {
      if (m.a !== 'choose' || mine || !S.offer[m.x]) return false;
      const c = S.offer[m.x]; S.offer.forEach(x => { if (x !== c && !x.own) S.decks['d' + S.lvl].push(x.i); });
      if (c.own) S.own.d[seat].shift();
      S.card = c; S.offer = null; S.kind = 'do'; S.swap = false; Game.bump(S); return true;
    }
    if (k === 'do') {
      if (!mine) return false;
      if (m.a === 'time' && S.card.s && !S.end) { S.end = now + S.card.s * 1000; return true; }
      if (m.a === 'done') { S.kind = 'rate'; Game.bump(S); return true; }
      return false;
    }
    if (k === 'rate') { if (m.a !== 'rate' || mine || ![1, 2, 3].includes(m.x)) return false; Game.give(S, S.turn, m.x * (S.x2 ? 20 : 10)); Game.next(S); return true; }
    if (k === 'td') { if (m.a !== 'td' || !mine || typeof m.x !== 'boolean') return false; m.x ? Game.say(S) : Game.offer(S); Game.bump(S); return true; }
    if (k === 'wheel') {
      if (m.a !== 'spin' || !mine) return false;
      const x = WHEEL[S.w = Game.rnd(WHEEL.length)];
      if (x.p) Game.give(S, seat, x.p * (S.x2 ? 2 : 1)); if (x.j) S.jok[seat]++; if (x.x) S.dbl = true;
      if (x.s) { const g = Math.min(x.s, S.score[o]); S.score[o] -= g; S.score[seat] += g; }
      S.kind = 'spun'; Game.bump(S); return true;
    }
    return false;
  },
  settle(S, ok) { S.ok = ok; const c = S.card; if (ok) { Game.give(S, S.turn, S.x2 ? 40 : 20); S.kind = 'right'; } else { Game.offer(S); S.card = c; S.ok = false; } Game.bump(S); },
  /* واش يبان لكل واحد. النقاط مخبيين حتى لآخر المستوى، والحدود وأسئلة لاخر ما يخرجو أبدا. */
  view(S, seat, now = Date.now()) {
    const { ph, names, man, guest, len, lvl, to, n, i, turn, kind, card, x2, jok, stayed, swap, w, ok, step, pay, tie, gift, wins, back } = S, open = ph === 'gate' || ph === 'end';
    return { ph, names, man, guest, len, lvl, to, n, i, turn, kind, card, x2, jok, stayed, swap, w, ok, step, pay, tie, gift, wins, back,
      score: open ? S.score : null, bar: Math.min(1, Math.max(S.goal && S.goal !== Infinity && S.goal !== null ? S.pot / S.goal : 0, S.size ? S.i / S.size : 0)),
      offer: kind === 'offer' && seat !== turn ? S.offer : null, voted: S.votes.map(x => x !== null), set: S.lim.map(x => !!x), res: S.res, rem: S.end ? Math.max(0, S.end - now) : null };
  },
  text: (t, man) => t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => man ? m : f),
};
