{
const $app = document.getElementById('app'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const read = (box, k) => { try { return JSON.parse(box().getItem(k)) } catch { return null } }, write = (box, k, x) => { try { box().setItem(k, JSON.stringify(x)) } catch {} };
const long = () => localStorage, tab = () => sessionStorage;
// Claude pages block outside connections, so only the one-phone mode runs there.
const ONLINE = isSecureContext && !window.claude && !/claude/i.test(location.hostname) && location.protocol !== 'file:';
const WOOL = ['#ffffff', '#33303a', '#ff9ec4', '#ffe14d', '#a5e8ff', '#c79bff', '#ff6d5a', '#5fd6a2', '#c98f5c', '#ffb35c', '#8ea2ff', '#d5f05a'];

// mood: 0 calm, 1 happy, 2 sad
function sheep(c, mood = 0, crown) {
  const eye = mood === 1 ? '<path d="M38 57q5-7 10 0M56 57q5-7 10 0"/>' : `<g fill="#fff"><circle cx="43" cy="56" r="6"/><circle cx="61" cy="56" r="6"/></g><g fill="#16240f" stroke="none"><circle cx="44" cy="${mood ? 59 : 56}" r="2.6"/><circle cx="60" cy="${mood ? 59 : 56}" r="2.6"/></g>`;
  const mouth = ['M46 71q6 4 12 0', 'M43 69q9 12 18 0', 'M45 74q7-7 14 0'][mood];
  return `<svg viewBox="0 0 104 104" aria-hidden="true"><g stroke="#16240f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M38 84v14M66 84v14"/><path fill="${WOOL[c]}" d="M30 86a15 15 0 0 1-15-19 15 15 0 0 1 1-26 15 15 0 0 1 17-20 18 18 0 0 1 38 0 15 15 0 0 1 17 20 15 15 0 0 1 1 26 15 15 0 0 1-15 19z"/><path fill="#6b4a3a" d="M31 50q-14-6-19 5 10 9 20 3M73 50q14-6 19 5-10 9-20 3"/><path fill="#8a6250" d="M33 46q19-13 38 0 3 34-19 36-22-2-19-36z"/>${eye}<path d="${mouth}"/><path fill="${WOOL[c]}" d="M34 47a8 8 0 0 1 8-12 11 11 0 0 1 20 0 8 8 0 0 1 8 12q-18-8-36 0z"/>${crown ? '<path fill="#ffb400" d="M34 26 30 4l13 10 9-13 9 13L74 4l-4 22z"/>' : ''}</g></svg>`;
}
const HERO = `<svg class="hero" viewBox="0 0 400 270" role="img" aria-label="نعجة كحلة وحدها قدام القطيع"><circle cx="330" cy="56" r="36" fill="#ffdd3c"/><path d="M0 150Q90 92 200 138T400 118V270H0z" fill="#5fb634"/><path d="M0 196Q130 150 260 196T400 186V270H0z" fill="#3f8f2a"/>
${[[176, 66, 74], [236, 58, 74], [292, 72, 74], [204, 104, 88], [272, 108, 88]].map(([x, y, w], i) => `<svg x="${x}" y="${y}" width="${w}" height="${w}">${sheep(0, i % 2 ? 0 : 2)}</svg>`).join('')}<ellipse cx="92" cy="246" rx="66" ry="11" fill="#2c6d1c"/><svg x="8" y="84" width="168" height="168">${sheep(1, 1)}</svg></svg>`;

let mode = null, me = null, name = '', g = null, v = null, pick = null, local = 0, key = '', turn = 0, ready = false, rounds = 10, net = null, code = '', live = 0, heard = Date.now(), seq = 0, joining = false;

const save = () => mode === 'host' ? write(long, 'minority-host', { g, code }) : write(tab, 'minority-one', mode === 'one' ? { g, turn } : null);
const seenDeck = () => { // questions already played on this phone go to the back
  let seen = []; try { seen = JSON.parse(localStorage.getItem('minority-seen')) || [] } catch {}
  const a = QUESTIONS.map(q => [seen.lastIndexOf(q[0] + q[1]), Math.random(), q]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2]);
  try { localStorage.setItem('minority-seen', JSON.stringify([...seen, ...a.slice(0, rounds).map(q => q[0] + q[1])].slice(-QUESTIONS.length))) } catch {}
  return a;
};
const boss = () => mode === 'one' || mode === 'host';
// Every change on the phone that runs the game goes through here.
function run(name, ...args) {
  Engine[name](g, ...args);
  sync();
}
function sync() { save(); show(Engine.view(g, Date.now())); push() }
function show(view) {
  if (v && (v.round !== view.round || view.phase === 'lobby')) pick = null;
  if (mode === 'guest' && view.voted.includes(me) && pick === null) pick = -1; // reloaded after voting
  v = view; local = Date.now() + v.left; draw();
}
const act = a => mode === 'guest' ? net?.send({ id: me, a }) : apply(me, a);
function apply(id, a) { // a comes from another phone: trust nothing
  if (!a || typeof a !== 'object' || (a.t === 'vote' && g.votes[id] === a.i)) return;
  if (a.t === 'join') run('join', id, a.name);
  else if (a.t === 'vote') run('vote', id, a.i, a.round);
}

const list = (ps, extra = () => '') => `<ul class="flock">${ps.map((p, i) => `<li style="--i:${i}">${extra(p)}${sheep(p.c, p.mood)}${esc(p.name)}</li>`).join('')}</ul>`;
const ranking = ps => `<ol class="rank">${Engine.rank(ps).map(p => `<li class="${p.id === me ? 'me' : ''}"><span>${p.r}</span>${sheep(p.c, p.r === 1 && p.score ? 1 : 0, p.r === 1 && p.score)}<span>${esc(p.name)}</span><i>${v.phase === 'reveal' && v.gain[p.id] ? '+' + v.gain[p.id] : ''}</i><span class="pt">${p.score}</span></li>`).join('')}</ol>`;
const RULES = `<ol class="steps panel"><li>يخرج سؤال فيه زوج خيارات.</li><li>كل واحد يختار بالسر. اهدر، اكذب، غلّط صحابك!</li><li>اللي اختاروا <b>الخيار اللي فيه الناس قلال</b> يربحو 100.</li><li>وحدك في خيارك؟ تربح 200. تعادل ولا كامل كيف كيف؟ والو.</li></ol>`;

const screens = {
  home: () => `<h1 class="center">الأقلية تكسب</h1>${HERO}<p class="note">ما تتبعش القطيع! اختار اللي ما يختاروهش لخرين.</p>
    ${ONLINE ? '<button class="btn" data-do="host">كل واحد بتيليفونو</button>' : ''}<button class="btn ${ONLINE ? 'alt' : ''}" data-do="one">تيليفون واحد يدور بيناتنا</button>${RULES}`,
  name: () => `<h1 class="center">الأقلية تكسب</h1>${HERO}<form data-form="me"><label for="nm">واش اسمك؟</label><input id="nm" maxlength="14" autocomplete="off" value="${esc(name)}" required><p>&nbsp;</p><button class="btn">ندخل نلعب</button></form>${RULES}`,
  lobby: () => {
    const n = v.players.length, few = n < Engine.MIN;
    return `<h1 class="center">شكون يلعب؟</h1>
    ${mode === 'one' ? `<form class="add" data-form="add"><label for="nm">اسم اللاعب<input id="nm" maxlength="14" autocomplete="off"></label><button class="btn" ${n >= Engine.MAX ? 'disabled' : ''}>زيد</button></form>` : ''}
    ${mode === 'host' ? `<div class="qr" role="img" aria-label="رمز QR تاع الغرفة">${qr()}</div><button class="btn" data-do="share">ابعث الرابط لصحابك</button><p class="note" id="shared" role="status">يصوّرو الرمز ولا يحلّو الرابط، يكتبو اسمهم ويدخلو. بلا حساب. خلي اللعبة محلولة عندك.</p>` : ''}
    <div class="panel">${n ? list(v.players, p => boss() && p.id !== me ? `<button class="rm" data-do="rm" data-id="${esc(p.id)}" aria-label="نحّي ${esc(p.name)}">✕</button>` : '') : '<p class="note">مازال ما دخل حتى واحد.</p>'}</div>
    ${boss() ? `<div><b>شحال من سؤال؟</b><div class="seg">${[5, 10, 15].map(r => `<button data-do="rounds" data-r="${r}" aria-pressed="${r === g.rounds}">${r}</button>`).join('')}</div></div>
    <button class="btn" data-do="start" ${few ? 'disabled' : ''}>${few ? 'لازم 3 لاعبين على الأقل' : `نبداو (${n} ${n > 10 ? 'لاعب' : 'لاعبين'})`}</button><button class="btn alt" data-do="quit">رجوع</button>` : '<p class="note">استنى، مول الغرفة راح يبدا اللعبة.</p>'}`;
  },
  full: () => `<h1 class="center">الغرفة معمّرة</h1>${HERO}<p class="note">كاين 12 لاعب. إذا خرج واحد، تقدر تدخل في بلاصتو.</p>`,
  pass: () => { const p = v.players[turn];
    return `<div class="bar"><span>السؤال ${v.round} من ${v.rounds}</span><span>${turn + 1} / ${v.players.length}</span></div><h1 class="center">عطي التيليفون لـ ${esc(p.name)}</h1><div class="hero">${sheep(p.c)}</div><p class="note">غير ${esc(p.name)} يشوف الشاشة!</p><button class="btn" data-do="ready">أنا ${esc(p.name)}، وريني السؤال</button>`; },
  vote: () => {
    const mine = v.players.find(p => p.id === me), h = i => pick === null ? '' : pick === i ? 'on' : pick === -1 ? '' : 'off';
    const last = v.round === v.rounds;
    return `<div class="bar"><span>السؤال ${v.round} من ${v.rounds}${last ? '، النقاط دوبل!' : ''}</span>${mode === 'one' ? `<span>${esc(v.players[turn].name)}</span>` : `<span>${mine ? mine.score + ' نقطة' : ''}</span><span class="clock" id="clock"></span>`}</div>
    <div class="ask"><h2>${esc(v.q[0])}</h2></div><div class="pick" style="flex:1;display:flex;flex-direction:column">
    ${[0, 1].map(i => `<button class="half ${h(i)}" data-do="vote" data-i="${i}" aria-pressed="${pick === i}" ${mine || mode === 'one' ? '' : 'disabled'}><span class="big">${esc(v.q[i + 1])}</span>${pick === i ? '<span class="tag">خيارك</span>' : ''}</button>`).join('')}</div>
    <div class="foot">${mode === 'one' ? 'واش يختارو لخرين؟ اختار العكس!' : `<span id="count" role="status"></span>${mode === 'host' && pick !== null ? '<button class="btn alt" data-do="stopvote">ما نستناوش، نكشفو دروك</button>' : ''}`}</div>`; },
  reveal: () => {
    const won = v.gain[me], voted = me in v.votes;
    const say = v.win < 0 ? (new Set(Object.values(v.votes)).size === 2 ? ['تعادل!', 'النص بالنص، حتى واحد ما ربح.'] : ['والو!', Object.keys(v.votes).length ? 'كامل اختاريتو كيف كيف، كي القطيع.' : 'حتى واحد ما اختار.'])
      : mode === 'one' ? ['الأقلية ربحت!', Object.keys(v.gain).length === 1 ? 'واحد وحدو ضد كامل القطيع.' : 'القطيع خسر.']
      : won ? [`ربحت ${won}!`, Object.keys(v.gain).length === 1 ? 'وحدك ضد كامل القطيع.' : 'هربت من القطيع.'] : voted ? ['باااع!', 'تبعت القطيع، ما ربحت والو.'] : ['راح عليك الوقت!', 'المرة الجاية اختار بالخف.'];
    return `<div class="verdict" role="status"><div class="big">${say[0]}</div><b>${say[1]}</b><p>${esc(v.q[0])}</p></div>
    ${[0, 1].map(i => { const ps = v.players.filter(p => v.votes[p.id] === i).map(p => ({ ...p, mood: v.win < 0 ? 0 : v.win === i ? 1 : 2 }));
      return `<section class="half ${v.win === i ? 'win' : v.win < 0 ? '' : 'lost'}"><span class="big">${esc(v.q[i + 1])}: ${ps.length}</span>${v.win === i ? '<span class="tag">الأقلية تكسب!</span>' : ''}${list(ps)}</section>`; }).join('')}
    <div class="foot">${boss() ? `<button class="btn" data-do="next">${v.round === v.rounds ? 'شكون ربح؟' : 'السؤال اللي بعدو'}</button>` : '<span>استنى السؤال اللي بعدو…</span>'}<div class="panel">${ranking(v.players)}</div>${boss() && v.round < v.rounds ? '<button class="btn alt" data-do="stop">نحبسو هنا ونشوفو شكون ربح</button>' : ''}</div>`; },
  end: () => {
    const r = Engine.rank(v.players), top = r.filter(p => p.r === 1), many = Math.max(...r.map(p => p.many)), flock = r.filter(p => p.many === many && p.r !== 1);
    const names = a => a.map(p => esc(p.name)).join(' و');
    return `<div class="champ">${top.map(p => sheep(p.c, 1, true)).slice(0, 3).join('')}<div class="big">${names(top)}</div><b>${top.some(p => p.id === me) ? 'انت اللي ربحت،' : top.length > 1 ? 'تعادلو في المرتبة الأولى' : 'بطل السهرة'} بـ ${top[0].score} نقطة</b></div>
    <div class="panel">${ranking(v.players)}</div>
    ${many && flock.length ? `<p class="note">تبعو القطيع ${many === 1 ? 'مرة' : many === 2 ? 'مرتين' : many + (many > 10 ? ' مرة' : ' مرات')}، لقب «خروف السهرة»: ${names(flock)}</p>` : ''}
    ${boss() ? '<button class="btn" data-do="again">نعاودو</button><button class="btn alt" data-do="quit">نخرج</button>' : '<p class="note">إذا حبيتو تعاودو، مول الغرفة يبدا لعبة جديدة.</p>'}`; },
};

function draw() {
  let s = 'home';
  const out = v && mode !== 'one' && !v.players.some(p => p.id === me);
  if (mode && !v) s = 'wait';
  else if (mode && out) s = v.players.length >= Engine.MAX ? 'full' : 'name';
  else if (mode) s = v.phase === 'vote' && mode === 'one' && !ready ? 'pass' : v.phase;
  const k = JSON.stringify([mode, s, pick, turn, v?.round, s === 'lobby' && [v.players, v.rounds], s === 'end' && v.players]);
  if (k !== key) {
    const fresh = key.split(',')[1] !== k.split(',')[1], held = document.getElementById('nm')?.value;
    key = k;
    $app.className = s === 'vote' || s === 'reveal' ? 'game' + (s === 'reveal' ? ' show' : '') : '';
    $app.innerHTML = s === 'wait' ? `<h1 class="center">راني ندخل للغرفة…</h1>${HERO}<p class="note">إذا طوّلت، قول لمول الغرفة يخلي اللعبة محلولة عندو.</p>` : screens[s]();
    const nm = document.getElementById('nm');
    if (nm) { if (held && !fresh) nm.value = held; if (s === 'lobby') nm.focus() }
    if (fresh || s === 'pass') scrollTo(0, 0);
  }
  tick();
}
function tick() {
  if (v?.phase !== 'vote' || mode === 'one') return;
  const left = Math.max(0, Math.ceil((local - Date.now()) / 1000)), c = document.getElementById('clock'), n = document.getElementById('count');
  if (c) { c.textContent = left; c.classList.toggle('hot', left <= 5) }
  if (n) n.textContent = `${v.voted.length} من ${v.players.length} اختارو${pick !== null ? '. تقدر تبدل خيارك حتى يكملو كامل' : ''}`;
  if (mode === 'host' && Date.now() >= g.end) run('reveal');
}
setInterval(tick, 250);

const go = {
  one() { mode = 'one'; me = null; g = Engine.create(rounds); sync() },
  async host() { mode = 'host'; g = Engine.create(rounds); await connect(); if (!net) return; code = Net.newRoom(); history.replaceState(null, '', '#r=' + code); await open(); sync() },
  stopvote() { run('reveal') },
  rounds(d) { rounds = g.rounds = +d.r; sync() },
  rm(d) { run('leave', d.id) },
  start() { turn = 0; ready = false; run('start', seenDeck(), Date.now()) },
  ready() { ready = true; draw() },
  vote(d) {
    const i = +d.i;
    if (mode !== 'one') { pick = i; draw(); act({ t: 'vote', i, round: v.round }); return }
    const id = v.players[turn].id; ready = false; turn++;
    run('vote', id, i, v.round);
  },
  next() { turn = 0; ready = false; run('next', Date.now()) },
  stop() { g.phase = 'end'; sync() },
  again() { g.phase = 'lobby'; sync() },
  quit() { net?.close(); net = null; if (code) history.replaceState(null, '', location.pathname); code = ''; mode = g = v = null; note(''); key = ''; save(); draw() },
  async share() {
    const url = location.href, say = t => { const e = document.getElementById('shared'); if (e) e.textContent = t };
    try { if (navigator.share) await navigator.share({ title: 'الأقلية تكسب', text: 'أرواح تلعب معانا:', url }); else { await navigator.clipboard.writeText(url); say('الرابط تكوبيا. كوليه لصحابك.') } }
    catch (e) { if (e.name !== 'AbortError') say(url) }
  },
};
$app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) go[b.dataset.do](b.dataset) });
$app.addEventListener('submit', e => {
  e.preventDefault(); const nm = e.target.querySelector('input').value.trim(); if (!nm) return;
  if (e.target.dataset.form === 'add') { e.target.querySelector('input').value = ''; run('join', 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nm) }
  else { name = nm; write(long, 'minority-me', { id: me, name }); joining = true; act({ t: 'join', name }) }
});

// ---- phones: ../shared/net.js carries messages, the host phone runs the engine ----
const load = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.append(e) });
const note = t => { const e = document.getElementById('off'); if (e.textContent !== t) e.textContent = t; e.hidden = !t };
const awake = () => navigator.wakeLock?.request('screen').catch(() => {});
const qr = () => { const q = qrcode(0, 'M'); q.addData(location.href); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) };
function push() { if (mode === 'host' && net) net.send({ s: seq = Math.max(seq + 1, Date.now()), v: Engine.view(g, Date.now()) }) }
async function connect() {
  const old = read(long, 'minority-me');
  me = old?.id ?? crypto.randomUUID(); name = old?.name ?? ''; write(long, 'minority-me', { id: me, name });
  draw();
  try { await load('../shared/mqtt.min.js'); await load('../shared/net.js'); if (mode === 'host') await load('../shared/qrcode.js'); net = {} }
  catch { note('ما قدرناش نحمّلو اللعبة. شوف الأنترنت وعاود حل الصفحة.') }
}
async function open() {
  net = await Net.open({ room: code, host: mode === 'host', onStatus: n => { live = n; if (n) push() }, onMsg(m) {
    if (mode === 'host') { if (typeof m?.id === 'string' && /^[0-9a-f-]{36}$/.test(m.id) && m.id !== me) apply(m.id, m.a); return }
    if (!m?.v || m.s <= seq) return; // brokers can deliver out of order
    seq = m.s; heard = Date.now(); show(m.v);
    if (v.players.some(p => p.id === me)) joining = false;
  } });
  awake(); heard = Date.now();
}
// Repeating the full state and my last action makes a lost message harmless.
setInterval(() => {
  if (!code || !net?.send) return;
  if (mode === 'host') push();
  else if (joining) act({ t: 'join', name });
  else if (v?.phase === 'vote' && pick >= 0 && pick !== null) act({ t: 'vote', i: pick, round: v.round });
  const quiet = Date.now() - heard;
  note(!live && quiet > 4000 ? 'الكونيكسيون طاحت، راني نعاود نربط…' : mode === 'guest' && quiet > 9000 ? 'مول الغرفة ماشي هنا. قولولو يحل اللعبة.' : '');
  if (live && mode === 'host') heard = Date.now();
}, 2500);
document.addEventListener('visibilitychange', () => { if (code && document.visibilityState === 'visible') { awake(); push() } });

const linked = /^#r=([a-z0-9]{12})$/.exec(location.hash)?.[1], hosted = read(long, 'minority-host'), one = read(tab, 'minority-one');
if (linked && ONLINE) {
  code = linked;
  if (hosted?.code === linked) { mode = 'host'; g = hosted.g } else mode = 'guest';
  connect().then(async () => { if (!net) return; await open(); if (mode === 'host') sync() });
} else if (one) { mode = 'one'; ({ g, turn } = one); show(Engine.view(g, Date.now())) } else draw();
}
