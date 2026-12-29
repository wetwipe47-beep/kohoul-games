/* Rules of the game, no screen and no network. The host phone runs this. */
globalThis.Engine = (() => {
  const TIME = { question: 20000, reveal: 4500, chest: 12000, victim: 12000, opened: 5000 };
  const START = 200;
  const CHESTS = [['gain', 100], ['gain', 150], ['gain', 200], ['gain', 300], ['steal', 100], ['steal', 200], ['steal', 'half'], ['bomb', 150], ['bomb', 'half']];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickOne = a => a[Math.floor(Math.random() * a.length)];
  const go = (s, phase, now) => { s.phase = phase; s.step++; s.deadline = TIME[phase] ? now + TIME[phase] : 0; };

  const create = (mode, names) => ({ mode, phase: 'lobby', step: 0, deadline: 0, qn: 0, total: 10, teams: names.map((name, i) => ({ name, c: i, score: START })), players: {}, deck: [], q: null, answers: {}, queue: [], cur: null, chests: null, ev: null });

  const size = (s, t) => Object.values(s.players).filter(p => p.team === t).length;

  function join(s, id, name, team) {
    name = String(name ?? '').trim().slice(0, 14);
    if (!name || typeof id !== 'string' || id.length > 40) return;
    if (!s.players[id] && Object.keys(s.players).length >= 24) return;
    const p = s.players[id] ??= { name, team: null, correct: 0, loot: 0 };
    p.name = name;
    // A team can be changed only before the start; a latecomer may still choose one.
    if (Number.isInteger(team) && s.teams[team] && (s.phase === 'lobby' || p.team === null)) p.team = team;
  }

  const canStart = s => s.mode === 'solo' || s.teams.filter((_, t) => size(s, t)).length >= 2;

  function start(s, questions, total, now) {
    if (!canStart(s)) return false;
    if (s.mode === 'multi') {
      const keep = s.teams.map((_, t) => t).filter(t => size(s, t));
      s.teams = keep.map(t => s.teams[t]);
      for (const p of Object.values(s.players)) p.team = p.team === null ? null : keep.indexOf(p.team);
    }
    for (const t of s.teams) t.score = START;
    for (const p of Object.values(s.players)) p.correct = p.loot = 0;
    s.total = s.mode === 'solo' ? total * s.teams.length : total;
    s.deck = questions.slice(0, s.total);
    s.total = s.deck.length;
    s.qn = 0;
    next(s, now);
    return true;
  }

  function next(s, now) {
    s.answers = {}; s.queue = []; s.cur = null; s.chests = null; s.ev = null;
    if (s.qn >= s.total) { s.q = null; return go(s, 'end', now); }
    const [text, right, ...wrong] = s.deck[s.qn++];
    const options = shuffle([right, ...wrong]);
    s.q = { text, options, right: options.indexOf(right) };
    if (s.mode === 'solo') { s.cur = (s.qn - 1) % s.teams.length; go(s, 'ready', now); } else go(s, 'question', now);
  }

  function answer(s, id, qn, choice, now) {
    if (s.phase !== 'question' || qn !== s.qn || !Number.isInteger(choice) || !(choice in s.q.options)) return;
    const team = s.mode === 'solo' ? s.cur : s.players[id]?.team;
    if (team == null || s.answers[team]) return;
    const ok = choice === s.q.right;
    s.answers[team] = { by: id, choice };
    if (ok) { s.queue.push(team); if (s.players[id]) s.players[id].correct++; }
    const waiting = s.mode === 'solo' ? 0 : s.teams.length - Object.keys(s.answers).length;
    if (!waiting) go(s, 'reveal', now);
  }

  function nextRobber(s, now) {
    s.ev = null;
    if (!s.queue.length) return next(s, now);
    s.cur = s.queue.shift();
    s.chests ??= shuffle(CHESTS).map(([kind, amt]) => ({ kind, amt, by: null }));
    go(s, 'chest', now);
  }

  const mayAct = (s, id, step) => step === s.step && (s.mode === 'solo' || s.answers[s.cur]?.by === id);

  function open(s, i, now) {
    const c = s.chests?.[i];
    if (s.phase !== 'chest' || !c || c.by !== null) return;
    c.by = s.cur; s.ev = { i, kind: c.kind, team: s.cur };
    if (c.kind !== 'steal') return settle(s, null, now);
    if (s.teams.length === 2) return settle(s, 1 - s.cur, now);
    go(s, 'victim', now);
  }

  function settle(s, victim, now) {
    const { kind, amt } = s.chests[s.ev.i], me = s.teams[s.cur];
    const from = kind === 'steal' ? s.teams[victim] : me;
    if (!from || victim === s.cur) return;
    // Scores never go below zero.
    const pts = kind === 'gain' ? amt : amt === 'half' ? Math.ceil(from.score / 20) * 10 : Math.min(amt, from.score);
    if (kind === 'steal') from.score -= pts;
    me.score += kind === 'bomb' ? -pts : pts;
    const p = s.players[s.answers[s.cur]?.by];
    if (p) p.loot += kind === 'bomb' ? -pts : pts;
    s.ev = { ...s.ev, amt, pts, victim, seed: Math.floor(Math.random() * 1000) };
    go(s, 'opened', now);
  }

  function act(s, id, m, now) {
    if (!m || typeof m !== 'object') return;
    if (m.a === 'join') join(s, id, m.name, m.team);
    else if (m.a === 'answer') answer(s, id, m.qn, m.choice, now);
    else if (m.a === 'ready' && s.phase === 'ready' && m.step === s.step) go(s, 'question', now);
    else if (m.a === 'open' && mayAct(s, id, m.step)) open(s, m.i, now);
    else if (m.a === 'victim' && s.phase === 'victim' && mayAct(s, id, m.step)) settle(s, m.team, now);
  }

  function tick(s, now) {
    if (!s.deadline || now < s.deadline) return false;
    if (s.phase === 'question') go(s, 'reveal', now);
    else if (s.phase === 'reveal') nextRobber(s, now);
    else if (s.phase === 'chest') open(s, pickOne(s.chests.map((c, i) => i).filter(i => s.chests[i].by === null)), now);
    else if (s.phase === 'victim') settle(s, pickOne(s.teams.map((_, t) => t).filter(t => t !== s.cur)), now);
    else if (s.phase === 'opened') nextRobber(s, now);
    return true;
  }

  /* What the phones may see: no right answer and no chest contents before their time. */
  function view(s, now) {
    const { deck, deadline, ...v } = s;
    const showAll = s.phase === 'opened' && !s.queue.length;
    return {
      ...v, left: deadline ? Math.max(0, deadline - now) : 0, span: TIME[s.phase] || 0,
      q: s.q && s.phase !== 'ready' ? { ...s.q, right: s.phase === 'question' ? null : s.q.right } : null,
      answers: s.phase === 'question' ? Object.fromEntries(Object.entries(s.answers).map(([t, a]) => [t, { by: a.by }])) : s.answers,
      queue: s.phase === 'question' ? [] : s.queue,
      players: s.phase === 'question' ? Object.fromEntries(Object.entries(s.players).map(([k, p]) => [k, { name: p.name, team: p.team }])) : s.players,
      chests: s.chests && s.chests.map(c => c.by !== null || showAll ? c : { by: null })
    };
  }
  return { create, act, start, tick, view, canStart, shuffle, TIME, START, CHESTS };
})();
