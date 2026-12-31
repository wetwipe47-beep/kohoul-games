{
/* localStorage باش يكملو حتى غدوة. تتمحى وحدها بعد 36 ساعة، ولا كي تكمل السهرة. */
const mem = { get(k) { try { const o = JSON.parse(localStorage['binatna-' + k]); if (Date.now() - o.t < 1296e5) return o.v; localStorage.removeItem('binatna-' + k); } catch {} return null; }, set(k, v) { try { localStorage['binatna-' + k] = JSON.stringify({ t: Date.now(), v }); } catch {} }, del(k) { try { localStorage.removeItem('binatna-' + k); } catch {} } };
const wins = { get() { try { return Game.wins(JSON.parse(localStorage['binatna-wins'])); } catch { return [0, 0]; } }, set(w) { try { localStorage['binatna-wins'] = JSON.stringify(w); } catch {} } };
const $ = id => document.getElementById(id), app = $('app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clean = s => String(s ?? '').trim().slice(0, 16);
const rand = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
let room = /^#r=([a-z0-9]{12})$/.exec(location.hash)?.[1] || null;
let S = null, v = null, net = null, online = false, endAt = 0, painted = '', heard = 0, name = '', was = null, spun = 0, gone = false;
const id = mem.get('id') || rand(); mem.set('id', id);
const host = () => !!S, me = () => host() ? 0 : 1, ot = () => 1 - me();
const link = () => location.href.split('#')[0] + '#r=' + room;

function show(x) { v = x; endAt = v.rem === null ? 0 : performance.now() + v.rem; if (v.ph === 'end') { wins.set(v.wins); mem.del('join'); } paint(); sounds(); }
function push() { S.q = (S.q || 0) + 1; S.ph === 'end' ? mem.del('host') : mem.set('host', { room, S }); show(Game.view(S, 0)); net?.send({ v: { ...Game.view(S, 1), q: S.q } }); }
function onMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (!host()) { if (m.v) { heard = Date.now(); if (!(m.v.q < v?.q)) show(m.v); /* broker بطيء يقدر يجيب حالة قديمة */ } return; }
  if (m.t === 'hi' && typeof m.id === 'string') {
    // البلاصة تتعاود غير إذا الهاتف القديم سكت (بدل الـonglet مثلا)
    if (S.guest !== m.id && (!S.guest || Date.now() - heard > 12000)) { S.guest ? (S.guest = m.id) : Game.join(S, m.id, clean(m.name) || 'حبيبي', m.w); }
    if (S.guest === m.id) heard = Date.now();
    push();
  } else if (m.id === S.guest && Game.act(S, 1, m)) push();
}
function act(a, more) { const m = { a, n: v.n, ...more }; if (host()) { if (Game.act(S, 0, m)) push(); } else net?.send({ ...m, id }).then(ok => { if (!ok) netBar(); }); }
const hi = () => { if (!host() && name) net?.send({ t: 'hi', id, name, w: wins.get() }); };
async function open() {
  heard = Date.now();
  net = await Net.open({ room, host: host(), onMsg, onStatus(n) { const o = online; online = n > 0; if (online && !o) host() ? push() : hi(); netBar(); } });
  setInterval(() => { hi(); netBar(); }, 4000); wake();
}
const wake = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) { wake(); hi(); } });
function netBar() {
  const lost = v && v.ph !== 'lobby' && v.guest && Date.now() - heard > 13000;
  $('net').hidden = !net || (online && !lost) || (v?.ph === 'end' && v.step === 3);
  $('back').hidden = !online || !lost;
  $('nett').textContent = !online ? 'الكونيكسيون راهي مقطوعة، رانا نعاودو…' : 'الهاتف لاخر ماراهوش متصل. خليو الصفحة مفتوحة في زوج.';
  if (gone && !lost && $('dlg').open) $('dlg').close();
  gone = lost;
}
let cue = '';
function sounds() {
  Sound.level(v.lvl); if (v.ph !== 'end') Sound.back();
  const now = v.ph + v.n + v.step + (v.gift ?? ''); if (now === cue) return; cue = now;
  if (v.ph === 'gate' || (v.ph === 'end' && v.step === 0)) Sound.fx('beat'); else if (v.ph === 'end') { if (v.step === 3) Sound.fade(); else if (v.gift !== null && v.step === 1) Sound.fx('win'); }
  else if (v.ph === 'play') ({ right: 'good', offer: v.ok === false ? 'bad' : 'card', do: 'card', spun: 'spin', td: 'card', wheel: 'card' })[v.kind] && Sound.fx({ right: 'good', offer: v.ok === false ? 'bad' : 'card', do: 'card', spun: 'spin', td: 'card', wheel: 'card' }[v.kind]);
}

/* الشباك اللي قدام الفراش: السما تتبدل مع المستوى، من الصباح لليل */
const SKY = [['#4fb0e0', '#c9ecf5', '#8cc46a', '#5a9b4c', '#fff', '#eadfcd', '#f2766b'], ['#f58a3c', '#ffd98a', '#d98a3a', '#a85d2a', '#fff1d8', '#fbd9a4', '#c9502e'], ['#5b2467', '#ff8a5c', '#74294f', '#4b173c', '#f3c0c4', '#d9798c', '#ffcf6b'], ['#0a0e36', '#3b3f94', '#1a1d55', '#10133d', '#7a7fc9', '#343a8a', '#c9b8ff'], ['#12040d', '#3d1230', '#1d0815', '#12040d', '#8a3340', '#5d141f', '#e8402f']];
const flame = 'M0-44C9-24 18-16 18-3a18 18 0 0 1-36 0C-18-16-9-24 0-44Z';
function scene(l, small) {
  const [a, b, h1, h2, fr, wall, pil] = SKY[l], sun = [[270, 62, 24, '#ffe25a'], [212, 92, 30, '#fff0b0'], [200, 118, 32, '#ffd76a'], [262, 52, 22, '#f6f0d2'], [280, 48, 16, '#e9c9a8']][l];
  const stars = l > 2 ? [[126, 36], [150, 70], [182, 28], [214, 58], [236, 26], [292, 88], [164, 100], [118, 84]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.6 : 2.6}" fill="#fff"/>`).join('') : '';
  return `<div class="scene${small ? ' s' : ''}"><svg viewBox="0 ${small ? 20 : 0} 400 ${small ? 160 : 250}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sk" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="gl"><stop stop-color="#ffb055" stop-opacity=".75"/><stop offset="1" stop-color="#ffb055" stop-opacity="0"/></radialGradient></defs>
<path d="M0-200h400v500H0z" fill="${wall}"/><path d="M96 14h208v140H96z" fill="url(#sk)"/>${stars}<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="${sun[3]}"/>${l === 3 ? `<circle cx="252" cy="46" r="19" fill="#141848"/>` : ''}${l === 0 ? '<path d="M120 60q8-14 22-8 8-14 24-4 16-2 16 12Z" fill="#fff"/>' : ''}
<path d="M96 128q50-34 100-8t108-14v48H96z" fill="${h1}"/><path d="M96 142q60-18 110 0t98-8v20H96z" fill="${h2}"/><path d="M90 8h220v152H90zM102 20v128h92V20zm104 0v128h92V20z" fill="${fr}" fill-rule="evenodd"/>
<path d="M60 0h52q-2 90-30 164H52Q66 80 60 0Z" fill="${pil}"/><path d="M340 0h-52q2 90 30 164h30Q334 80 340 0Z" fill="${pil}"/><path d="M60 0h18q0 90-16 164H52Q66 80 60 0Z" fill="#000" opacity=".14"/><path d="M340 0h-18q0 90 16 164h10Q334 80 340 0Z" fill="#000" opacity=".14"/>
${l === 4 ? `<circle cx="200" cy="112" r="120" fill="url(#gl)"/><path d="M184 118h32v44h-32z" fill="#ffe9d6"/><path d="M206 118h10v44h-10z" fill="#d99a86"/><g transform="translate(200 108)"><path d="${flame}" fill="#ff9a3c"/><path d="${flame}" transform="translate(0 2) scale(.5)" fill="#fff3d0"/></g>` : ''}
<path d="M-10 190q0-28 28-28h364q28 0 28 28v80H-10z" fill="${h2}"/><path d="M46 204q-8-34 26-36h84q32 2 26 36z" fill="#fffaf0"/><path d="M218 204q-6-34 26-36h84q34 2 26 36z" fill="#fffaf0"/><path d="M46 204q-4-16 2-26 30 22 134 10 2 8 0 16zM218 204q-2-8 0-16 100 10 134-10 6 10 2 26z" fill="#000" opacity=".12"/>
<path d="M-10 214q110-26 210-6t210-6v60H-10z" fill="${pil}"/><path d="M-10 214q110-26 210-6t210-6v12q-110-16-210 6t-210 0z" fill="#fff" opacity=".28"/></svg></div>`;
}
const heart = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C-5 10 2 0 7 1q4 0 5 4 1-4 5-4c5-1 12 9-5 20Z" fill="currentColor"/></svg>';
const btn = (d, t, c = '', x) => `<button class="btn ${c}" data-do="${d}"${x === undefined ? '' : ` data-x="${x}"`}>${t}</button>`;
const ln = (d, t) => `<button class="ln" data-do="${d}">${t}</button>`;
const field = `<label class="f" for="name">اسمك<input class="field" id="name" maxlength="16" autocomplete="off" required></label>`;
const nm = s => esc(v.names[s]), mf = (s, m, f) => v.man[s] ? m : f, g = (m, f) => mf(me(), m, f);
const txt = (t, s) => esc(Game.text(t, v.man[s]));
const mute = () => `<button data-do="mute" aria-label="${Sound.on ? 'طفي الصوت' : 'شعل الصوت'}"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11v6h4l6 5V6l-6 5z" fill="currentColor"/>${Sound.on ? '<path d="M18 10q3 4 0 8M22 7q6 7 0 14"/>' : '<path d="m19 11 6 6m0-6-6 6"/>'}</svg></button>`;
const top = () => `${scene(v.lvl, 1)}<header class="top"><span>${LEVELS[v.lvl].name}، المستوى ${v.lvl + 1} من 5</span>${mute()}<div class="bar" role="img" aria-label="الطريق للمستوى الجاي"><i style="width:${Math.round(v.bar * 100)}%"></i></div></header>${v.x2 ? '<p class="hot">النقاط على زوج في هاد الدالة!</p>' : ''}${v.stayed ? `<p class="hot">نزيدو شوية في «${LEVELS[v.lvl].name}»</p>` : ''}`;
const foot = (b = '', skip = 'نفوّتو هادي') => { const k = v.turn === me() && v.jok[me()] && !v.x2 && !v.voted[me()] && ['quiz', 'write', 'do'].includes(v.kind); return `<div class="push">${b}<div class="row">${k ? ln('joker', `الجوكر ×2 (${v.jok[me()]})`) : ''}${skip ? ln('skip', skip) : ''}${ln('stop', 'نحبسو')}</div></div>`; };
const wait = t => `<section class="card" aria-live="polite"><p>${t}</p></section>`;
const answers = () => { const s = 1 - v.turn, t = v.turn, L = LEVELS[v.lvl], c = v.card, f = x => c.k === 'quiz' ? L.quiz[c.i][2][x] : esc(x); return `<div class="ans"><div>جواب ${nm(s)}<b>${f(c.p[s])}</b></div><div>تخمين ${nm(t)}<b>${f(c.p[t])}</b></div></div>`; };
const ask = () => { const c = v.card, q = LEVELS[v.lvl][c.k || v.kind][c.i], s = 1 - v.turn; return Game.text(q[s === me() ? 0 : 1], v.man[s]); };
const score = () => `<div class="final">${[0, 1].map(s => `<div class="beat">${nm(s)}<b>${v.score[s]}</b></div>`).join('')}</div>`;

const screens = {
  start: () => { const h = mem.get('host'), j = mem.get('join'), r = h?.room || j?.room; return `${scene(0)}<h1>بيناتنا</h1><p>أسئلة وتحديات ليكم في زوج، من الفراش بلا نوضان. تبدا ضحك مع الصباح، وتكمل على ضو الشمع.</p>${r ? `<a class="btn" style="display:grid;place-items:center;text-decoration:none" href="#r=${r}">نكملو اللعبة اللي حبسناها</a>` : ''}
<form id="new">${field}<fieldset><legend>نتا ولا نتي؟</legend><div class="seg"><label><input type="radio" name="man" value="1" required><span>الراجل</span></label><label><input type="radio" name="man" value="0"><span>المرا</span></label></div></fieldset><fieldset><legend>شحال من دالة على الأكثر؟</legend><div class="seg"><label><input type="radio" name="len" value="6"><span>30</span></label><label><input type="radio" name="len" value="12" checked><span>60</span></label><label><input type="radio" name="len" value="18"><span>90</span></label></div></fieldset><button class="btn">لعبة جديدة</button></form><p class="small">للمتزوجين، +18</p>`; },
  join: () => `${scene(0)}<h1>بيناتنا</h1><p>كاين واحد يستنى فيك. اكتب اسمك وادخل.</p><form id="join">${field}<button class="btn">ندخل</button></form><p class="small">للمتزوجين، +18</p>`,
  wait: () => `${scene(0)}<h2>رانا نتصلو…</h2><p>إذا طولت، شوف بلي الصفحة مفتوحة في الهاتف لاخر.</p>`,
  full: () => `${scene(0)}<h2>هاد السهرة عامرة</h2><p>كاين زوج هواتف داخلين. إذا بدلت الصفحة، استنى شوية وتدخل وحدك.</p>`,
  lobby: () => `${scene(0, 1)}<h2>دخّل الهاتف لاخر</h2><p>يصور هاد الكود، ولا ابعثلو الرابط.</p><div class="qr">${qr()}</div>${btn('share', 'نبعث الرابط')}<p class="small">الرابط هو المفتاح تاع السهرة. ما تبعثوه لحتى واحد من غيركم، وخلي هاد الصفحة مفتوحة.</p>`,
  setup: () => v.set[me()] ? `${scene(0)}<h2>راك${g('', 'ي')} ${g('واجد', 'واجدة')}</h2><p aria-live="polite">نستناو ${nm(ot())}…</p>` : `${scene(0, 1)}<h2>بيناتك وبين هاتفك</h2><p>${nm(ot())} ما ${mf(ot(), 'يشوفش', 'تشوفش')} واش ${g('تختار', 'تختاري')} هنا.</p>
<form id="set"><fieldset><legend>${g('علّم', 'علّمي')} غير الحوايج اللي ما تحب${g('', 'ي')}همش الليلة. ما يخرجوش كامل.</legend><div class="chk">${Object.entries(LIMITS).map(([k, t]) => `<label><input type="checkbox" name="lim" value="${k}">${t}</label>`).join('')}</div></fieldset>
<label class="f" for="own-d">تحديات سرية من عندك، كل واحد في سطر<textarea class="field" id="own-d" maxlength="4000" placeholder="يخرجو كمفاجأة في آخر مستويين"></textarea></label><label class="f" for="own-q">أسئلة سرية لـ${nm(ot())}، كل واحد في سطر<textarea class="field" id="own-q" maxlength="4000" placeholder="يخرجو في وسط اللعب"></textarea></label>
<button class="btn">واجد${g('', 'ة')}، نبداو</button></form><p class="small">أي واحد يقدر يفوّت أي حاجة ولا يحبس في أي وقت، بلا ما يخسر نقاط وبلا ما يقول علاش.</p>`,
  play: () => top() + kinds[v.kind](),
  gate: () => { const mine = v.voted[me()], [a, b] = v.score; return `${scene(v.to)}<h2>${a === b ? 'راكم متعادلين!' : `${nm(a > b ? 0 : 1)} في الصدارة`}</h2>${score()}<h2>نطلعو لـ«${LEVELS[v.to].name}»؟</h2><p>${mine ? 'وصل جوابك. نستناو الجواب لاخر.' : `${LEVELS[v.to].hint}. ما نطلعو غير إذا وافقتو في زوج.`}</p><div class="push">${mine ? '' : btn('yes', 'نطلعو') + btn('no', 'نبقاو هنا شوية', 'alt')}<div class="row">${ln('stop', 'نحبسو')}</div></div>`; },
  pause: () => `${scene(v.lvl)}<h2>حبسنا هنا</h2><p>كلش محفوظ في الهواتف حتى لغدوة. تقدرو تغلقو الصفحة، وترجعو من نفس الرابط.</p><div class="push">${v.res[me()] ? `<p aria-live="polite"><b>نستناو ${nm(ot())} ${mf(ot(), 'يضغط', 'تضغط')} ثاني.</b></p>` : btn('resume', 'نكملو اللعب')}${btn('finish', 'نخلصو ونشوفو النقاط', 'alt')}<div class="row">${ln('invite', 'نرجعو الهاتف لاخر')}</div></div>`,
  end: () => ends[v.step](),
};
const ends = [
  () => { const [a, b] = v.score, w = a > b ? 0 : 1; return `${scene(v.lvl)}<h1>${a === b ? 'تعادل!' : `${nm(w)} ${mf(w, 'ربح', 'ربحت')}!`}</h1>${score()}<p class="hot">في كل السهرات: الراجل ${v.wins[0]}، المرا ${v.wins[1]}</p><div class="push">${btn('go', a || b ? 'نشوفو ظرف المفاجأة' : 'نكملو')}</div>`; },
  () => { const mine = v.tie || v.pay !== me(); return `${scene(v.lvl, 1)}<h1>ظرف المفاجأة</h1>${v.gift === null ? `<p>${mine ? `${g('اختار', 'اختاري')} ظرف.` : `${nm(ot())} ${mf(ot(), 'راه يختار', 'راهي تختار')}. واش راح يجيك؟`}</p><div class="env">${[0, 1, 2].map(i => `<button data-do="open" data-x="${i}" aria-label="ظرف ${i + 1}"${mine ? '' : ' disabled'}><svg viewBox="0 0 120 84"><rect width="120" height="84" rx="8" fill="#fffaf0"/><path d="M0 76 46 38h28l46 38q0 8-8 8H8q-8 0-8-8Z" fill="#f1cdb9"/><path d="M4 2h112L66 48q-6 5-12 0Z" fill="#ffe3cc"/><path d="M60 60c-22-15-14-30-6-30q5 0 6 5 1-5 6-5c8 0 16 15-6 30Z" fill="#d2304f"/></svg></button>`).join('')}</div>` : `<p>${v.tie ? 'الزهر اختار، ' : ''}على حساب <b>${nm(v.pay)}</b>:</p>${wait(Game.text(GIFTS[v.gift], v.man[v.pay]))}<div class="push">${btn('go', 'نكملو')}</div>`}`; },
  () => `${scene(v.lvl)}<h1>آخر كلمة</h1>${wait('كل واحد يقول للاخر: واش كانت أحلى لحظة ليه في السهرة؟')}<div class="push">${btn('go', 'قلناها، نطفيو الشمعة')}</div>`,
  () => `<div class="off"><svg viewBox="0 0 120 190" aria-hidden="true"><g class="fl"><circle cx="60" cy="60" r="58" fill="#ff9a3c" opacity=".16"/><g transform="translate(60 74)"><path d="${flame}" fill="#ff9a3c"/><path d="${flame}" transform="translate(0 2) scale(.5)" fill="#fff3d0"/></g></g><path d="M36 100h48v90H36z" fill="#ffe9d6"/><path d="M68 100h16v90H68z" fill="#c98876"/></svg><h2>حطو التيليفونات، الباقي ليكم</h2>${ln('again', 'سهرة جديدة')}</div>`,
];
const chooser = () => `<div class="opts">${v.offer.map((c, i) => `<button class="opt" data-do="choose" data-x="${i}">${c.own ? '<b class="tag">من تحدياتك السرية: </b>' : ''}${txt(c.t, v.turn)}</button>`).join('')}</div>`;
const kinds = {
  quiz() { const m = me(), t = v.turn === m; return `<p><b>${t ? `${g('خمّن', 'خمّني')} واش ${mf(ot(), 'جاوب', 'جاوبت')} ${nm(ot())}` : `${g('جاوب', 'جاوبي')} على روحك، و${nm(ot())} ${mf(ot(), 'يخمن', 'تخمن')}`}</b></p><h2>${ask()}</h2>${v.voted[m] ? `<p aria-live="polite">وصل جوابك. نستناو ${nm(ot())}…</p>` : `<div class="opts">${LEVELS[v.lvl].quiz[v.card.i][2].map((o, i) => `<button class="opt" data-do="pick" data-x="${i}">${o}</button>`).join('')}</div>`}${foot()}`; },
  write() { const m = me(), t = v.turn === m; return `<p><b>${t ? `${g('اكتب', 'اكتبي')} واش راح ${mf(ot(), 'يكتب', 'تكتب')} ${nm(ot())}` : `${g('اكتب', 'اكتبي')} جوابك في السر`}</b></p><h2>${ask()}</h2>${v.voted[m] ? `<p aria-live="polite">وصل جوابك. نستناو ${nm(ot())}…</p>` : `<form id="write"><input class="field" id="ans" maxlength="80" autocomplete="off" required aria-label="جوابك"><button class="btn">نبعث</button></form>`}${foot()}`; },
  judge() { return `<h2>${ask()}</h2>${answers()}${v.turn === me() ? `<p>${nm(ot())} ${mf(ot(), 'يقرر', 'تقرر')} إذا التخمين صحيح…</p>${foot()}` : `<p><b>التخمين قريب من جوابك؟</b></p>${foot(btn('ok', 'صحيح') + btn('ko', 'غالط', 'alt'))}`}`; },
  right() { return `<h1>صحيح!</h1><h2>${ask()}</h2>${answers()}<p class="hot">${nm(v.turn)} ${mf(v.turn, 'جمع', 'جمعت')} نقاط. الحساب يبان في آخر المستوى.</p>${foot(btn('go', 'نكملو'), '')}`; },
  offer() { const t = v.turn === me(); return `${v.ok === false ? `<h2>التخمين غالط: تحدي!</h2>${answers()}` : `<h2>${v.swap ? 'نبدلو التحدي' : 'وقت التحدي'}</h2>`}${t ? wait(`${nm(ot())} ${mf(ot(), 'راه يختارلك', 'راهي تختارلك')} تحدي من ثلاثة…`) : `<p><b>${g('اختار', 'اختاري')} واش ${mf(ot(), 'يدير', 'تدير')} ${nm(ot())}:</b></p>${chooser()}`}${foot()}`; },
  do() { const t = v.turn === me(), c = v.card; return `<h2>${c.q ? (t ? `${g('جاوب', 'جاوبي')} بالهدرة` : `${nm(v.turn)} ${mf(v.turn, 'يجاوب', 'تجاوب')} بالهدرة`) : t ? 'التحدي تاعك' : `التحدي تاع ${nm(v.turn)}`}</h2><section class="card${c.own ? ' own' : ''}" aria-live="polite">${c.own ? `<p class="tag">${c.q ? 'سؤال سري' : 'تحدي سري'} من عند ${nm(1 - v.turn)}</p>` : ''}<p>${txt(c.t, v.turn)}</p>${!c.s ? '' : v.rem === null ? (t ? btn('time', `نبداو الوقت: ${c.s === 60 ? 'دقيقة' : c.s + ' ثانية'}`) : '') : '<div class="time" id="clock"></div>'}</section>${foot(t ? btn('done', c.q ? 'جاوبت' : 'درناها') : '')}`; },
  rate() { return v.turn === me() ? `<h2>قداش تستاهل؟</h2>${wait(`${nm(ot())} ${mf(ot(), 'راه يقيّم', 'راهي تقيّم')}. النقاط يبقاو مخبيين حتى لآخر المستوى.`)}${foot('', '')}` : `<h2>قداش تعطي لـ${nm(v.turn)}؟</h2><div class="rate">${[1, 2, 3].map(x => `<button data-do="rate" data-x="${x}"><span>${heart.repeat(x)}</span><span>${['مليحة', 'هايلة', 'ذوبتني'][x - 1]}</span><b dir="ltr">+${x * (v.x2 ? 20 : 10)}</b></button>`).join('')}</div>${foot('', '')}`; },
  td() { return `<h1>صراحة ولا جرأة؟</h1>${v.turn === me() ? `<p>صراحة: سؤال ${g('تجاوب', 'تجاوبي')} عليه بالهدرة. جرأة: تحدي ${mf(ot(), 'يختارو', 'تختارو')} ${nm(ot())}.</p><div class="opts">${btn('truth', 'صراحة')}${btn('dare', 'جرأة')}</div>` : wait(`${nm(v.turn)} ${mf(v.turn, 'راه يختار', 'راهي تختار')}…`)}${foot()}`; },
  wheel() { return `<h1>عجلة الحظ</h1>${wheel()}${foot(v.turn === me() ? btn('spin', `${g('دوّر', 'دوّري')} العجلة`) : `<p>${nm(v.turn)} ${mf(v.turn, 'راح يدوّرها', 'راح تدوّرها')}…</p>`)}`; },
  spun() { const x = WHEEL[v.w], w = nm(v.turn), t = x.p ? `${w}: ${x.t} نقطة` : x.s ? `${w} ${mf(v.turn, 'سرق', 'سرقت')} حتى ${x.s} نقطة من ${nm(1 - v.turn)}!` : x.j ? `جوكر جديد لـ${w}` : 'الدالة الجاية بنقاط على زوج!'; return `<h1>عجلة الحظ</h1>${wheel(v.w)}<h2 class="after" aria-live="polite">${t}</h2>${foot(btn('go', 'نكملو', 'after'), '')}`; },
};
function wheel(w) {
  const col = ['#fffaf0', '#d2304f', '#ffcf6b', '#fffaf0', '#d2304f', '#ffcf6b'], P = (d, r) => [150 + r * Math.sin(d * Math.PI / 180), 150 - r * Math.cos(d * Math.PI / 180)].map(x => x.toFixed(1)).join(' ');
  return `<div class="wheel"><svg viewBox="0 0 300 306" role="img" aria-label="عجلة الحظ"><circle cx="150" cy="156" r="146" fill="#26161c"/><g class="d"${w == null ? '' : ` data-w="${w}"`}>${WHEEL.map((x, i) => `<path d="M150 150L${P(i * 60 - 30, 136)}A136 136 0 0 1 ${P(i * 60 + 30, 136)}Z" fill="${col[i]}" stroke="#26161c" stroke-width="3"/><text x="150" y="58" transform="rotate(${i * 60} 150 150)" text-anchor="middle" direction="rtl" font-size="23" font-weight="800" fill="${i % 3 === 1 ? '#fff' : '#26161c'}">${x.p ? x.p + '+' : x.t}</text>`).join('')}</g><circle cx="150" cy="150" r="20" fill="#26161c"/><path d="M134 0h32l-16 34z" fill="#fff" stroke="#26161c" stroke-width="3"/></svg></div>`;
}
function qr() { const q = qrcode(0, 'M'); q.addData(link()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
function paint() {
  const s = !room ? 'start' : !host() && !name ? 'join' : !v ? 'wait' : !host() && v.guest !== id ? 'full' : v.ph;
  document.body.dataset.l = s === 'gate' ? v.to : ['play', 'pause', 'end'].includes(s) ? v.lvl : 0;
  const html = screens[s]();
  if (html !== painted) {
    // واش كتب يبقى كي يوصل ميساج من الهاتف لاخر في نفس الشاشة
    const keep = [...app.querySelectorAll('form')].map(f => [f.id, [...f.elements].map(e => [e.value, e.checked])]), act = document.activeElement?.id, same = was === s + v?.n;
    app.innerHTML = painted = html;
    if (same) { keep.forEach(([i, xs]) => { const f = $(i); if (f) xs.forEach(([a, b], k) => { const e = f.elements[k]; if (e && e.type !== 'submit' && e.tagName !== 'BUTTON' && e.tagName !== 'FIELDSET') { if (/radio|checkbox/.test(e.type)) e.checked = b; else e.value = a; } }); }); if (act) $(act)?.focus(); } else scrollTo(0, 0);
    was = s + v?.n;
    const d = app.querySelector('[data-w]');
    if (d) { const to = 1800 - d.dataset.w * 60; d.style.transform = `rotate(${to}deg)`; if (spun !== v.n && !matchMedia('(prefers-reduced-motion:reduce)').matches) d.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${to}deg)` }], { duration: 3000, easing: 'cubic-bezier(.15,.7,.15,1)' }); spun = v.n; }
  }
  tick(); netBar();
}
function tick() { const c = $('clock'); if (c) { const r = Math.max(0, Math.ceil((endAt - performance.now()) / 1000)); c.textContent = r || 'كمل الوقت'; if (!r && !c.dataset.z) { c.dataset.z = 1; navigator.vibrate?.(300); Sound.fx('end'); } } }
setInterval(tick, 250);

app.addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target), k = e.target.id;
  if (k === 'set') return act('set', { lim: f.getAll('lim'), d: $('own-d').value.split('\n'), q: $('own-q').value.split('\n') });
  if (k === 'write') return act('pick', { x: $('ans').value });
  const n = clean($('name').value); if (!n) return;
  if (k === 'new') { room = Net.newRoom(); S = Game.create(n, f.get('man') === '1', +f.get('len'), wins.get()); history.replaceState(null, '', '#r=' + room); push(); }
  else { name = n; mem.set('join', { room, name }); paint(); }
  open();
});
document.addEventListener('pointerdown', () => Sound.start(host() || !room));
// الكود يخرج في أي وقت، باش هاتف خرج يقدر يرجع لنفس الدالة
function invite() { $('dlg').innerHTML = `<h2>نرجعو الهاتف لاخر</h2><p>يصور هاد الكود ولا يفتح الرابط، ويرجع لنفس الدالة وبنفس النقاط. خليو هاد الصفحة مفتوحة.</p><div class="qr">${qr()}</div>${btn('share', 'نبعث الرابط')}${btn('close', 'نغلقو', 'alt')}`; $('dlg').showModal(); }
$('back').onclick = invite;
const onClick = async e => {
  const b = e.target.closest('[data-do]'); if (!b) return; const d = b.dataset.do;
  if (d === 'close') return $('dlg').close();
  if (d === 'invite') return invite();
  if (d === 'mute') { Sound.toggle(); return paint(); }
  Sound.fx('tap');
  const m = { yes: ['vote', true], no: ['vote', false], ok: ['judge', true], ko: ['judge', false], truth: ['td', true], dare: ['td', false] }[d];
  if (m) return act(m[0], { x: m[1] });
  if (b.dataset.x) return act(d, { x: +b.dataset.x });
  if (d !== 'share') return act(d);
  const u = link();
  try { if (navigator.share) await navigator.share({ text: 'السهرة علينا', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = 'تنسخ الرابط'; } }
  catch (x) { if (x.name !== 'AbortError') b.insertAdjacentHTML('afterend', `<p dir="ltr">${esc(u)}</p>`); }
};
app.addEventListener('click', onClick); $('dlg').addEventListener('click', onClick);
addEventListener('hashchange', () => location.reload());

const h = mem.get('host'), j = mem.get('join');
if (room && h?.room === room) { S = h.S; push(); open(); } else { if (room && j?.room === room) { name = j.name; open(); } paint(); }
}
