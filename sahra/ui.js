{
/* sessionStorage: كي يتغلق الـonglet ما يبقى والو في الهاتف. */
const mem = { get(k) { try { return JSON.parse(sessionStorage['sahra2-' + k]); } catch { return null; } }, set(k, v) { try { sessionStorage['sahra2-' + k] = JSON.stringify(v); } catch {} } };
const $ = id => document.getElementById(id), app = $('app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clean = s => String(s ?? '').trim().slice(0, 16);
const rand = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
let room = /^#r=([a-z0-9]{12})$/.exec(location.hash)?.[1] || null;
let S = null, v = null, net = null, online = false, endAt = 0, painted = '', heard = 0, name = '';
const id = mem.get('id') || rand(); mem.set('id', id);
const host = () => !!S, me = () => host() ? 0 : 1;
const link = () => location.href.split('#')[0] + '#r=' + room;

function show(x) { v = x; endAt = v.rem === null ? 0 : performance.now() + v.rem; paint(); }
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

const drop = 'M50 0C62 26 84 40 84 70a34 34 0 0 1-68 0C16 40 38 26 50 0Z';
/* الشمعة: الشعلة تكبر مع المستوى */
function candle(l) {
  const k = .55 + l * .14, y = 212 - 104 * k;
  return `<svg class="pic" viewBox="0 0 360 330" aria-hidden="true"><defs><radialGradient id="g"><stop stop-color="#ff8a4a" stop-opacity=".6"/><stop offset="1" stop-color="#d9365e" stop-opacity="0"/></radialGradient><linearGradient id="w" x2="1"><stop stop-color="#ffe3c8"/><stop offset=".55" stop-color="#f4b69f"/><stop offset="1" stop-color="#b9607a"/></linearGradient><linearGradient id="f" x2="0" y2="1"><stop stop-color="#ff7a3c"/><stop offset="1" stop-color="#ffd27a"/></linearGradient></defs>
<circle cx="180" cy="160" r="${110 + l * 12}" fill="url(#g)"/><ellipse cx="180" cy="306" rx="130" ry="16" fill="#1a040e"/>
<path d="M128 230q0-12 12-12h80q12 0 12 12v70h-104z" fill="url(#w)"/><path d="M128 230q0-12 12-12h80q12 0 12 12v14q-8 14-14 0-6-10-12 4v20q-7 12-14 0v-22q-8-10-16 0t-16 0v36q-7 12-14 0v-34q-10-14-18-2z" fill="#fff3e4"/>
<path d="M84 296h192q-8 18-34 18h-124q-26 0-34-18z" fill="#c98a3c"/><path d="M84 296h192l-3 6h-186z" fill="#ffd38a"/><path d="M180 220v-14" stroke="#260716" stroke-width="5" stroke-linecap="round"/>
<g transform="translate(${180 - 50 * k} ${y}) scale(${k})"><g class="fl"><path d="${drop}" fill="url(#f)"/><path d="${drop}" transform="translate(27 48) scale(.46 .5)" fill="#fff6dc"/></g></g></svg>`;
}
const lights = l => `<div class="lv" role="img" aria-label="المستوى ${l + 1} من ${LEVELS.length}">${LEVELS.map((_, i) => `<svg viewBox="16 0 68 104"${i <= l ? ' class="on"' : ''}><path d="${drop}"/></svg>`).join('')}</div>`;
const btn = (d, t, c = '') => `<button class="btn ${c}" data-do="${d}">${t}</button>`;
const stop = '<button class="stop" data-do="stop">نحبسو هنا</button>';
const field = `<label class="f" for="name">اسمك<input class="field" id="name" maxlength="16" autocomplete="off" required></label>`;

const screens = {
  start: () => `<h1>حرارة السهرة</h1><div class="big">${candle(2)}</div><p>تحديات وألعاب ليكم في زوج: تسخن شوية بشوية، واللي يجمع أكثر نقاط يربح الهدية.</p>
<form id="new">${field}<fieldset><legend>نتا ولا نتي؟</legend><div class="seg"><label><input type="radio" name="man" value="1" required><span>الراجل</span></label><label><input type="radio" name="man" value="0"><span>المرا</span></label></div></fieldset><fieldset><legend>قداش تطول السهرة؟</legend><div class="seg"><label><input type="radio" name="len" value="12"><span>عادية: 60 جولة</span></label><label><input type="radio" name="len" value="18" checked><span>طويلة: 90 جولة</span></label></div></fieldset><button class="btn">نبداو السهرة</button></form><p class="small">للمتزوجين، +18</p>`,
  join: () => `<h1>حرارة السهرة</h1><div class="big">${candle(2)}</div><p>كاين واحد يستنى فيك. اكتب اسمك وادخل.</p><form id="join">${field}<button class="btn">ندخل</button></form><p class="small">للمتزوجين، +18</p>`,
  wait: () => `<div class="big">${candle(0)}</div><h2>رانا نتصلو…</h2><p>إذا طولت، شوف بلي الصفحة مفتوحة في الهاتف لاخر.</p>`,
  full: () => `<div class="big">${candle(0)}</div><h2>هاد السهرة عامرة</h2><p>كاين زوج هواتف داخلين. إذا بدلت الصفحة، استنى شوية وتدخل وحدك.</p>`,
  lobby: () => `<h2>دخّل الهاتف لاخر</h2><p>يصور هاد الكود، ولا ابعثلو الرابط.</p><div class="qr">${qr()}</div>${btn('share', 'نبعث الرابط')}<p class="small">الرابط هو المفتاح تاع السهرة. ما تبعثوه لحتى واحد من غيركم، وخلي هاد الصفحة مفتوحة.</p><div class="mid">${candle(0)}</div>`,
  gate() {
    const first = v.to === 0, mine = v.voted[me()];
    return `${first ? `<div class="big">${candle(0)}</div>` : head(v.to)}<h2>${first ? 'واجدين؟' : `نطلعو لـ«${LEVELS[v.to].name}»؟`}</h2>
${first ? '' : `<p><b>${v.score[0] === v.score[1] ? 'راكم متعادلين!' : `${v.score[me()] > v.score[1 - me()] ? g('راك سابق', 'راكي سابقة') : `${esc(v.names[1 - me()])} في الصدارة`} بـ${Math.abs(v.score[0] - v.score[1])} نقطة`}</b></p>`}
<p>${mine ? 'وصل جوابك. نستناو الجواب لاخر.' : first ? 'اجمعو النقاط من التحديات والألعاب، والرابح يفتح ظرف الهدية. التفويت ما ينقص والو، وتقدرو تحبسو وقت ما تحبو.' : 'ما نطلعو غير إذا ضغطتو «نطلعو» في زوج.'}</p>
<div class="push">${mine ? '' : btn('yes', first ? 'واجد، نبداو' : 'نطلعو') + btn('no', first ? 'ماشي دروك' : 'نبقاو هنا شوية', 'alt')}${stop}</div>`;
  },
  play() { return head(v.lvl) + (v.stayed ? `<p class="got">نزيدو شوية في «${LEVELS[v.lvl].name}»</p>` : v.last?.p && v.last.seat !== null && v.kind !== 'result' ? `<p class="got">${nm(v.last.seat)}: +${v.last.p}</p>` : '') + kinds[v.kind](); },
  end() {
    const top = Math.max(...v.score), win = 1 - v.pay, mine = v.tie || win === me();
    if (!top) return `<div class="big">${candle(v.lvl)}</div><h1>سهرة زينة</h1><p>خليو الهواتف على جنب، والباقي ليكم في زوج.</p><div class="push">${btn('again', 'نعاودو من الأول', 'alt')}</div>`;
    return `${head(v.lvl)}<h1>${v.tie ? 'تعادل!' : mine ? 'ربحت السهرة!' : `${nm(win)} ${v.man[win] ? 'ربح' : 'ربحت'} السهرة!`}</h1>
${v.gift === null ? `<p>${mine ? `${g('اختار', 'اختاري')} ظرف: فيه الهدية.` : 'دروك يتفتح ظرف الهدية. واش راح يجيك؟'}</p><div class="env">${[0, 1, 2].map(i => `<button data-do="open" data-x="${i}" aria-label="ظرف ${i + 1}"${mine ? '' : ' disabled'}><svg viewBox="0 0 120 84"><rect width="120" height="84" rx="8" fill="#ffeedd"/><path d="M0 76 46 38h28l46 38v0q0 8-8 8H8q-8 0-8-8Z" fill="#f4cfc0"/><path d="M4 2h112L66 48q-6 5-12 0Z" fill="#ffdcc6"/><path d="M60 60c-22-15-14-30-6-30q5 0 6 5 1-5 6-5c8 0 16 15-6 30Z" fill="#d9365e"/></svg></button>`).join('')}</div>`
: `<p>${v.tie ? 'الزهر اختار' : 'الهدية على'} <b>${v.pay === me() ? 'حسابك' : `حساب ${nm(v.pay)}`}</b>:</p><section class="card"><p>${Game.gender(GIFTS[v.gift], v.man[v.pay])}</p></section>`}
<div class="push">${btn('again', 'نعاودو من الأول', 'alt')}</div>`;
  },
};
const g = (m, f) => v.man[me()] ? m : f;
const nm = s => esc(v.names[s]);
const head = l => `<header class="top"><div><b>${esc(v.names[0])}</b><strong>${v.score[0]}</strong></div><div>${candle(l)}${lights(l)}</div><div><b>${esc(v.names[1])}</b><strong>${v.score[1]}</strong></div></header>`;
const foot = b => `<div class="push">${b}${btn('skip', 'نفوّتو هادي', 'alt')}${stop}</div>`;
const heart = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C-5 10 2 0 7 1q4 0 5 4 1-4 5-4c5-1 12 9-5 20Z" fill="currentColor"/></svg>';
const kinds = {
  do() {
    const mine = v.turn === me(), sec = LEVELS[v.lvl].cards[v.card][1];
    return `<h2>${mine ? 'الدالة تاعك' : `الدالة تاع ${esc(v.names[v.turn])}`}</h2>
<section class="card${v.dbl ? ' dbl' : ''}" aria-live="polite">${v.dbl ? '<p class="tag">دوبل: النقاط على زوج!</p>' : ''}<p>${Game.text(v.lvl, v.card, v.man[v.turn])}</p>${!sec ? '' : v.rem === null ? (mine ? btn('time', `نبداو الوقت: ${sec} ثانية`) : `<p class="time">${sec}</p>`) : '<div class="time" id="clock"></div>'}</section>${foot(mine ? btn('done', 'درناها') : '')}`;
  },
  rate() {
    if (v.turn === me()) return `<h2>قداش تستاهل؟</h2><section class="card"><p>${esc(v.names[1 - me()])} راح ${v.man[1 - me()] ? 'يعطيك' : 'تعطيك'} النقاط…</p></section><div class="push">${stop}</div>`;
    return `<h2>قداش تعطي لـ${esc(v.names[v.turn])}؟</h2><div class="rate">${[1, 2, 3].map(x => `<button data-do="rate" data-x="${x}"><span>${heart.repeat(x)}</span><b>+${x * (v.dbl ? 20 : 10)}</b><small>${['مليحة', 'هايلة', 'ذوبتني'][x - 1]}</small></button>`).join('')}</div><div class="push">${stop}</div>`;
  },
  guess() {
    const own = v.who === me(), other = esc(v.names[v.who]);
    return `<h2>${own ? (v.man[me()] ? 'واش تفضل نتا؟' : 'واش تفضلي نتي؟') : `واش يعجب ${other} أكثر؟`}</h2><p>${v.voted[me()] ? 'وصل اختيارك. نستناو لاخر.' : own ? `${g('اختار', 'اختاري')} في السر. إذا ما تحزرتش، 20 نقطة ليك.` : `${g('احزر', 'احزري')}! إذا جات صحيحة، 20 نقطة ليك.`}</p>
${v.voted[me()] ? '' : `<div class="two">${PAIRS[v.card].map((t, i) => `<button data-do="pick" data-x="${i}">${t}</button>`).join('')}</div>`}${foot('')}`;
  },
  race: () => `<h2>سباق القلب</h2><p>${v.voted[me()] ? 'وصلت ضغطتك. نستناو لاخر.' : g('اضغط', 'اضغطي') + ' كي يحمار القلب، ماشي قبل! الأسرع يدي 20 نقطة.'}</p>${v.voted[me()] ? '' : `<button class="race" id="race" data-do="race" data-n="${v.n}" aria-label="القلب">${heart}</button>`}${foot('')}`,
  result() {
    const w = v.last.seat, how = v.was === 'guess' ? `${esc(v.names[v.who])} يعجبو أكثر: <b>${PAIRS[v.card][v.picks[v.who]]}</b>`.replace('يعجبو', v.man[v.who] ? 'يعجبو' : 'يعجبها')
      : v.picks.map((x, i) => `${esc(v.names[i])}: <b>${x < 0 ? 'قبل الوقت!' : `${(x / 1000).toFixed(2)} ثانية`}</b>`).join('<br>');
    return `<h2>${w === null ? 'حتى واحد ما ربح!' : `+${v.last.p} لـ${esc(v.names[w])}`}</h2><section class="card"><p>${how}</p></section><div class="push">${btn('go', 'نكملو')}${stop}</div>`;
  },
};
function qr() { const q = qrcode(0, 'M'); q.addData(link()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
function paint() {
  const s = !room ? 'start' : !host() && !name ? 'join' : !v ? 'wait' : !host() && v.guest !== id ? 'full' : v.ph;
  const html = screens[s]();
  if (html !== painted) { app.innerHTML = painted = html; scrollTo(0, 0); arm(); }
  tick(); netBar();
}
let red = 0;
function arm() { const b = $('race'); red = 0; if (b) setTimeout(() => { if (b.isConnected) { b.classList.add('on'); red = performance.now(); } }, v.wait); }
// pointerdown ماشي click، باش الوقت يكون عادل
function tap(b) { b.dataset.ms ??= red ? Math.round(performance.now() - red) : -1; b.classList.add('hit'); act('pick', { x: +b.dataset.ms }); }
app.addEventListener('pointerdown', e => { const b = e.target.closest('#race'); if (b) tap(b); });
function tick() { const c = $('clock'); if (c) { const r = Math.max(0, Math.ceil((endAt - performance.now()) / 1000)); c.textContent = r || 'كمل الوقت'; if (!r && !c.dataset.z) { c.dataset.z = 1; navigator.vibrate?.(300); } } }
setInterval(tick, 250);

app.addEventListener('submit', e => {
  e.preventDefault(); const n = clean($('name').value); if (!n) return;
  if (e.target.id === 'new') { room = Net.newRoom(); const f = new FormData(e.target); S = Game.create(n, f.get('man') === '1', +f.get('len')); history.replaceState(null, '', '#r=' + room); push(); }
  else { name = n; mem.set('name', { room, name }); paint(); }
  open();
});
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset.do;
  if (d === 'yes' || d === 'no') return act('vote', { x: d === 'yes' });
  if (d === 'race') return tap(b);
  if (b.dataset.x) return act(d, { x: +b.dataset.x });
  if (d !== 'share') return act(d);
  const u = link();
  try { if (navigator.share) await navigator.share({ text: 'السهرة علينا', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = 'تنسخ الرابط'; } }
  catch (x) { if (x.name !== 'AbortError') b.insertAdjacentHTML('afterend', `<p dir="ltr">${esc(u)}</p>`); }
});
addEventListener('hashchange', () => location.reload());

const h = mem.get('host'), j = mem.get('name');
if (room && h?.room === room) { S = h.S; push(); open(); } else { if (room && j?.room === room) { name = j.name; open(); } paint(); }
}
