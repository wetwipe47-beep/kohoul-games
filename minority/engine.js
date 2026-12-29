// Rules only: no screen, no network. The host phone runs this; the others get view(g).
const Engine = {
  MIN: 3, MAX: 12, TIME: 30000,
  create: (rounds = 10) => ({ phase: 'lobby', rounds, round: 0, players: [], votes: {}, gain: {}, deck: [], q: null, end: 0 }),
  join(g, id, name) {
    name = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (!name || g.players.some(p => p.id === id)) return;
    if (g.players.length >= Engine.MAX) return;
    let n = name, k = 2;
    while (g.players.some(p => p.name === n)) n = name + ' ' + k++;
    const c = [...Array(Engine.MAX).keys()].find(i => !g.players.some(p => p.c === i));
    g.players.push({ id, name: n, c, score: 0, few: 0, many: 0 });
  },
  leave(g, id) { if (g.phase === 'lobby') g.players = g.players.filter(p => p.id !== id) },
  start(g, deck, now) {
    if (g.players.length < Engine.MIN) return;
    for (const p of g.players) p.score = p.few = p.many = 0;
    g.deck = deck.slice(0, g.rounds); g.round = 0;
    Engine.next(g, now);
  },
  next(g, now) {
    if (g.round >= g.rounds) { g.phase = 'end'; return }
    g.q = g.deck[g.round++]; g.votes = {}; g.gain = {}; g.phase = 'vote'; g.end = now + Engine.TIME;
  },
  // round is checked so that a late message never counts for the next question
  vote(g, id, i, round) {
    if (g.phase !== 'vote' || round !== g.round || (i !== 0 && i !== 1) || !g.players.some(p => p.id === id)) return;
    g.votes[id] = i;
    if (g.players.every(p => p.id in g.votes)) Engine.reveal(g);
  },
  // Fewer votes wins. A tie, or everyone on one side, pays nobody. Alone pays double; so does the last question.
  reveal(g) {
    if (g.phase !== 'vote') return;
    g.phase = 'reveal';
    const n = [0, 1].map(i => Object.values(g.votes).filter(v => v === i).length);
    g.win = n[0] === n[1] || !n[0] || !n[1] ? -1 : n[0] < n[1] ? 0 : 1;
    if (g.win < 0) return;
    const pts = (n[g.win] === 1 ? 200 : 100) * (g.round === g.rounds ? 2 : 1);
    for (const p of g.players) {
      if (!(p.id in g.votes)) continue;
      if (g.votes[p.id] === g.win) { p.score += pts; p.few++; g.gain[p.id] = pts } else p.many++;
    }
  },
  // What the other phones may see: votes stay on the host until the reveal.
  view(g, now) {
    const { phase, rounds, round, players, q, gain, win } = g;
    return { phase, rounds, round, players, q, gain, win, left: Math.max(0, g.end - now),
      voted: Object.keys(g.votes), votes: phase === 'vote' ? {} : g.votes };
  },
  rank: ps => [...ps].sort((a, b) => b.score - a.score).map((p, _, s) => ({ ...p, r: s.findIndex(x => x.score === p.score) + 1 })),
};
if (typeof module !== 'undefined') module.exports = Engine;
