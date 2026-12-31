{
/* sessionStorage: كي يتغلق الـonglet ما يبقى والو في الهاتف. */
const mem = { get(k) { try { return JSON.parse(sessionStorage['know-' + k]); } catch { return null; } }, set(k, v) { try { sessionStorage['know-' + k] = JSON.stringify(v); } catch {} } };
const $ = id => document.getElementById(id), app = $('app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clean = s => String(s ?? '').trim().slice(0, 16);
const rand = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
let room = /^#r=([a-z0-9]{12})$/.exec(location.hash)?.[1] || null;
let S = null, v = null, net = null, online = false, painted = '', heard = 0, name = '';
const id = mem.get('id') || rand(); mem.set('id', id);
const host = () => !!S, me = () => host() ? 0 : 1;
const link = () => location.href.split('#')[0] + '#r=' + room;

function show(x) { v = x; paint(); }
function push() { mem.set('host', { room, S }); const x = Game.view(S); show(x); net?.send({ v: x }); }
function onMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (!host()) { if (m.v) { heard = Date.now(); show(m.v); } return; }
  if (m.t === 'hi' && typeof m.id === 'string') {
    // البلاصة تتعاود غير إذا الهاتف القديم سكت (بدل الـonglet مثلا)
    if (S.guest !== m.id && (!S.guest || Date.now() - heard > 12000)) { S.guest ? (S.guest = m.id) : Game.join(S, m.id, clean(m.name) || 'حبيبي'); }
    if (S.guest === m.id) heard = Date.now();
    push();
  } else if (m.id === S.guest && Game.act(S, 1, m)) push();
}
function act(a, more) { const m = { a, n: v.n, ...more }; if (host()) { if (Game.act(S, 0, m)) push(); } else net?.send({ ...m, id }).then(ok => { if (!ok) netBar(); }); }
const hi = () => { if (!host() && name) net?.send({ t: 'hi', id, name }); };
async function open() {
  heard = Date.now();
  net = await Net.open({ room, host: host(), onMsg, onStatus(n) { const was = online; online = n > 0; if (online && !was) host() ? push() : hi(); netBar(); } });
  setInterval(() => { hi(); netBar(); }, 4000); wake();
}
const wake = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) { wake(); hi(); } });
function netBar() {
  const lost = v && v.ph !== 'lobby' && v.guest && Date.now() - heard > 13000;
  $('net').hidden = !net || (online && !lost);
  $('net').textContent = !online ? 'الكونيكسيون راهي مقطوعة، رانا نعاودو…' : 'الهاتف لاخر ماراهوش متصل. خليو الصفحة مفتوحة في زوج.';
}

/* قلب مقسوم على زوج: يتجمعو كي يتوافقو. mood: near | join | far */
function heart(mood) {
  const g = { near: 16, join: 0, far: 34 }[mood], t = { near: 5, join: 0, far: 13 }[mood], ok = mood === 'join';
  const eye = (x, d) => ok ? `<path d="M${x - 11} 74q11-13 22 0" fill="none" stroke="#082429" stroke-width="6" stroke-linecap="round"/>` : `<circle cx="${x}" cy="70" r="13" fill="#fff"/><circle cx="${x + d}" cy="${mood === 'far' ? 75 : 70}" r="7" fill="#082429"/>`;
  const mouth = x => mood === 'far' ? `<path d="M${x - 10} 105q10-9 20 0" fill="none" stroke="#082429" stroke-width="5" stroke-linecap="round"/>` : `<path d="M${x - 10} 98q10 11 20 0" fill="none" stroke="#082429" stroke-width="5" stroke-linecap="round"/>`;
  return `<svg class="pic ${ok ? 'join' : ''}" viewBox="0 0 320 200" aria-hidden="true"><g transform="translate(${60 - g} 10) rotate(${-t} 100 170)"><g class="l"><path d="M100 42C93 24 78 10 55 10 32 10 10 25 10 55 10 95 50 135 100 172L112 144 88 114 112 82Z" fill="#ff7a66"/>${eye(56, 5)}${mouth(60)}</g></g>
<g transform="translate(${60 + g} 10) rotate(${t} 100 170)"><g class="r"><path d="M100 42C107 24 122 10 145 10 168 10 190 25 190 55 190 95 150 135 100 172L112 144 88 114 112 82Z" fill="#ffc24b"/>${eye(146, -5)}${mouth(142)}</g></g></svg>`;
}
const btn = (d, t, c = '') => `<button class="btn ${c}" data-do="${d}">${t}</button>`;
const link2 = (d, t) => `<button class="stop" data-do="${d}">${t}</button>`;
const field = `<label class="f" for="name">اسمك<input class="field" id="name" maxlength="16" autocomplete="off" required></label>`;
const nm = s => esc(v.names[s]), mf = (s, m, f) => v.man[s] ? m : f;
const bar = () => `<div class="bar"><div class="s0"><span>${nm(0)}</span><b>${v.score[0]}</b></div><small>${v.round + 1} من ${Game.ROUNDS}</small><div class="s1"><span>${nm(1)}</span><b>${v.score[1]}</b></div></div>`;
const opts = (d, list) => `<div class="opts">${list.map((t, i) => `<button class="opt" data-do="${d}" data-i="${i}">${t}</button>`).join('')}</div>`;

const screens = {
  start: () => `<h1>قداش تعرفني؟</h1><div class="big">${heart('near')}</div><p>واحد يجاوب على روحو، ولاخر يخمن. اللي يغلط يخلص بطلب رومانسي!</p>
<form id="new">${field}<fieldset><legend>نتا ولا نتي؟</legend><div class="seg"><label><input type="radio" name="man" value="1" required><span>الراجل</span></label><label><input type="radio" name="man" value="0"><span>المرا</span></label></div></fieldset><button class="btn">نبداو اللعبة</button></form><p class="small">للمتزوجين</p>`,
  join: () => `<h1>قداش تعرفني؟</h1><div class="big">${heart('near')}</div><p>كاين واحد يستنى فيك. اكتب اسمك وادخل.</p><form id="join">${field}<button class="btn">ندخل</button></form><p class="small">للمتزوجين</p>`,
  wait: () => `<div class="big">${heart('near')}</div><h2>رانا نتصلو…</h2><p>إذا طولت، شوف بلي الصفحة مفتوحة في الهاتف لاخر.</p>`,
  full: () => `<div class="big">${heart('far')}</div><h2>هاد اللعبة عامرة</h2><p>كاين زوج هواتف داخلين. إذا بدلت الصفحة، استنى شوية وتدخل وحدك.</p>`,
  lobby: () => `<h2>دخّل الهاتف لاخر</h2><p>يصور هاد الكود، ولا ابعثلو الرابط.</p><div class="qr">${qr()}</div>${btn('share', 'نبعث الرابط')}<p class="small">الرابط هو المفتاح تاع اللعبة. ما تبعثوه لحتى واحد من غيركم، وخلي هاد الصفحة مفتوحة.</p><div class="mid">${heart('near')}</div>`,
  rules: () => `<h1>كيفاش نلعبو؟</h1><div class="mid">${heart('near')}</div><p>${Game.ROUNDS} سؤال، بالدالة. واحد يجاوب على روحو في السر، ولاخر يخمن واش جاوب.</p><p>التخمين الصحيح بنقطة. التخمين الغالط بطلب رومانسي، يختارو لاخر.</p><p class="small">كل واحد يقدر يفوّت أي سؤال ولا أي طلب، بلا ما يقول علاش.</p><div class="push">${btn('go', 'نبداو')}</div>`,
  ask() {
    const m = me(), sub = v.sub === m, [self, other, list] = QUESTIONS[v.q], o = 1 - m;
    const wait = v.done[m], first = v.done[o];
    return `${bar()}<div class="mid">${heart('near')}</div><p class="s${v.sub}"><b>${sub ? 'جاوب' + mf(m, '', 'ي') + ' على روحك' : `خمّن${mf(m, '', 'ي')} واش جاوب${mf(o, '', 'ت')} ${nm(o)}`}</b></p><h2>${Game.text(sub ? self : other, v.man[v.sub])}</h2>
${wait ? `<p aria-live="polite">وصل جوابك. نستناو ${nm(o)}…</p>` : opts('pick', list)}<div class="push"><p class="small">${first && !wait ? `${nm(o)} ${mf(o, 'جاوب ويستنى', 'جاوبت وتستنى')} فيك.` : ''}</p><div class="row">${link2('skip', 'نفوّتو السؤال')}${link2('stop', 'نحبسو هنا')}</div></div>`;
  },
  show() {
    const m = me(), s = v.sub, g = 1 - s, ok = !v.reqs.length, [self, other, list] = QUESTIONS[v.q];
    const won = g === m ? `صحيح! تعرف${mf(g, '', 'ي')} ${nm(s)} مليح.` : `${nm(g)} ${mf(g, 'يعرفك', 'تعرفك')} مليح!`, lost = g === m ? 'غلطت' + mf(g, '!', 'ي!') : `${nm(g)} ${mf(g, 'غلط', 'غلطت')}!`;
    return `${bar()}<div class="mid">${heart(ok ? 'join' : 'far')}</div><h2 aria-live="polite">${ok ? won : lost}</h2><p>${Game.text(s === m ? self : other, v.man[s])}</p>
<div class="ans"><div class="s${s}">جواب ${nm(s)}<strong>${list[v.picks[s]]}</strong></div><div class="s${g}">تخمين ${nm(g)}<strong>${list[v.picks[g]]}</strong></div></div>
${ok ? '' : s === m ? `<p><b>واش تطلب${mf(m, '', 'ي')} من ${nm(g)}؟</b></p>${opts('req', reqs())}` : `<p>${nm(s)} ${mf(s, 'راه يختار', 'راهي تختار')} واش ${mf(s, 'يطلب', 'تطلب')} منك…</p>`}
<div class="push">${ok ? btn('next', 'السؤال الجاي') : ''}<div class="row">${!ok && s === m ? link2('next', 'بلا طلب') : ''}${link2('stop', 'نحبسو هنا')}</div></div>`;
  },
  pay() {
    const s = v.sub, g = 1 - s, mine = g === me();
    return `${bar()}<div class="mid">${heart('near')}</div><h2>${mine ? `${nm(s)} ${mf(s, 'طلب', 'طلبت')} منك` : `طلبك من ${nm(g)}`}</h2><section class="pay"><p>${reqs()[v.req]}</p></section>
<div class="push">${mine ? `<p>كي ${mf(g, 'تكمل', 'تكملي')}، ${nm(s)} ${mf(s, 'يضغط', 'تضغط')} «خلصت».</p>` : btn('done', 'خلصت')}${btn('skip', 'نفوّتو الطلب', 'alt')}<div class="row">${link2('stop', 'نحبسو هنا')}</div></div>`;
  },
  end() {
    const [a, b] = v.score, full = v.round === Game.ROUNDS, w = a > b ? 0 : 1;
    return `<div class="big">${heart('join')}</div><h1>${!full ? 'حبسنا هنا' : a === b ? 'تعادل!' : `${nm(w)} ${mf(w, 'ربح', 'ربحت')}!`}</h1><div class="final"><div class="s0">${nm(0)}<b>${a}</b></div><div class="s1">${nm(1)}<b>${b}</b></div></div>
<p>${!full ? 'النقاط اللي درتوهم حتى لدروك.' : a === b ? 'تعرفو بعضاكم قد قد. اختارو الخرجة الجاية في زوج.' : `${nm(w)} ${mf(w, 'يعرف لاخر أكثر، وهو يختار', 'تعرف لاخر أكثر، وهي تختار')} الخرجة الجاية.`}</p><div class="push">${btn('again', 'طرح جديد')}</div>`;
  },
};
const reqs = () => v.reqs.map((r, i) => REQUESTS[i][r]);
function qr() { const q = qrcode(0, 'M'); q.addData(link()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
function paint() {
  const s = !room ? 'start' : !host() && !name ? 'join' : !v ? 'wait' : !host() && v.guest !== id ? 'full' : v.ph;
  const html = screens[s]();
  if (html !== painted) { app.innerHTML = painted = html; scrollTo(0, 0); }
  netBar();
}

app.addEventListener('submit', e => {
  e.preventDefault(); const n = clean($('name').value); if (!n) return;
  if (e.target.id === 'new') { room = Net.newRoom(); S = Game.create(n, new FormData(e.target).get('man') === '1'); history.replaceState(null, '', '#r=' + room); push(); }
  else { name = n; mem.set('name', { room, name }); paint(); }
  open();
});
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset.do;
  if (d !== 'share') return act(d, b.dataset.i && { i: +b.dataset.i });
  const u = link();
  try { if (navigator.share) await navigator.share({ text: 'قداش تعرفني؟', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = 'تنسخ الرابط'; } }
  catch (x) { if (x.name !== 'AbortError') b.insertAdjacentHTML('afterend', `<p dir="ltr">${esc(u)}</p>`); }
});
addEventListener('hashchange', () => location.reload());

const h = mem.get('host'), g = mem.get('name');
if (room && h?.room === room) { S = h.S; push(); open(); } else { if (room && g?.room === room) { name = g.name; open(); } paint(); }
}
