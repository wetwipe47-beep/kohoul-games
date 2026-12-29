{
const $ = id => document.getElementById(id), app = $('app'), netbar = $('net');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k) { try { return JSON.parse(localStorage['ship-' + k]); } catch { return null; } }, set(k, v) { try { localStorage['ship-' + k] = JSON.stringify(v); } catch {} } };
let ac; const beep = (f, d = .12, w = 0, type = 'triangle') => { try { ac ??= new AudioContext; ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + w; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch {} };
const awake = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
document.addEventListener('pointerdown', awake, { once: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { awake(); S ? publish() : hi(); } });
const DARES = ['الخاسرين يجدفو في الأرض دقيقة كاملة.', 'القبطان الخاسر يغني أغنية يختاروها الرابحين.', 'الخاسرين يجيبو الماء للجميع، ماشي ماء البحر.', 'القبطان الخاسر يعطي التحية العسكرية لكل واحد من الرابحين.', 'واحد من الخاسرين يقلد حوتة حتى يضحك واحد من الرابحين.'];

/* ---------- الحالة ---------- */
let room = /^#r=([a-z0-9]{12})$/.exec(location.hash)?.[1] || null;
let S = null;               // عند الهاتف اللي دار اللعبة برك
let v = null, stamp = 0;    // واش يشوفو الناس كامل
let id = null, net = null, want = null, moved = false, heard = Date.now(), up = 0;
let mine = null;            // بواخري {g, ships}، يبقاو في هاتفي
let sel = 0, aim = null, target = null, lastKey = '', lastAt = '', prev = null;
const seenAt = {}, live = x => x === id || Date.now() - (seenAt[x] || 0) < 15000;
const tabId = Math.random().toString(36);
const link = () => location.href.split('#')[0] + '#r=' + room;
const me = () => v ? v.sides.findIndex(x => x.id === id) : -1;
const myId = () => { let x = store.get('id-' + room); if (!x) { x = crypto.randomUUID(); store.set('id-' + room, x); } return x; };

/* ---------- الشبكة: كل طلب يتعاود حتى يبان في الحالة ---------- */
function publish() { if (S && net) net.send({ s: stamp = Math.max(stamp + 1, Date.now()), v: { ...view(S), on: S.sides.map(x => live(x.id)) } }); }
function push() { store.set('host', { room, S }); v = view(S); settle(); publish(); paint(); }
function hi() { if (net && !S && id) net.send({ ...want, id }); }
function ask(x) { if (S) { if (handle({ ...x, id })) push(); } else { want = x; hi(); paint(); } }
function settle() {
  const t = me();
  if (want?.t === 'join' && (t >= 0 || v.ph !== 'lobby' || v.sides.length >= v.count)) want = null;
  if (want?.t === 'ships' && (t < 0 || v.g !== want.g || v.ph !== 'place' || v.sides[t].ready)) want = null;
  if (want?.t === 'shoot' && (v.g !== want.g || v.n !== want.n)) want = null;
}
function handle(x) { // كلش يجي من هاتف آخر، القواعد تتأكد منو
  const t = S.sides.findIndex(s => s.id === x.id);
  if (x.t === 'join') return join(S, x.id, x.name);
  if (t < 0 || x.g !== S.g) return false;
  if (x.t === 'ships') return place(S, t, x.ships);
  if (x.t === 'shoot') return x.n === S.n && shoot(S, t, x.to, x.cell);
  return false;
}
async function open() {
  if (!globalThis.Net || !isSecureContext) { netbar.hidden = false; netbar.textContent = 'هذا الموقع ما يقدرش يربط الهواتف'; return; }
  net?.close(); id = myId(); mine = store.get('mine-' + room);
  net = await Net.open({
    room, host: !!S,
    onMsg(x) {
      if (moved || !x || typeof x !== 'object') return;
      if (S) {
        if (typeof x.id !== 'string' || x.id.length > 40) return;
        const back = !live(x.id); seenAt[x.id] = Date.now();
        if (handle(x)) push(); else if (x.t || back) { publish(); paint(); }
      } else if (x.v && Array.isArray(x.v.sides) && x.s > stamp) { stamp = x.s; heard = Date.now(); v = x.v; settle(); paint(); }
    },
    onStatus(n) { up = n; S ? publish() : hi(); bar(); }
  });
  S ? publish() : hi();
}
function bar() {
  const lost = !S && room && Date.now() - heard > 12000;
  netbar.hidden = moved || !net || up > 0 && !lost;
  netbar.textContent = up ? 'الهاتف اللي دار اللعبة ماشي متصل. لازم يخلي الصفحة محلولة.' : 'راني نعاود نتكونيكطا…';
}
setInterval(() => { if (S) { publish(); paint(); } bar(); }, 2500);
setInterval(() => { if (want) hi(); }, 1500);
setInterval(() => { if (!want) hi(); }, 4000);
// نفس اللعبة محلولة في زوج صفحات عند المضيف: الجديدة تكمل والقديمة تحبس
addEventListener('storage', e => { if (e.key === 'ship-tab' && S && JSON.parse(e.newValue)?.room === room) { S = null; net?.close(); net = null; moved = true; lastKey = ''; paint(); } });
function hostNow(s) { S = s; v = view(S); store.set('tab', { room, tabId }); history.replaceState(null, '', '#r=' + room); }

/* ---------- الرسم تاع الخريطة، الخانة = 10 ---------- */
const compass = `<g fill="none" stroke="currentColor" stroke-width=".5"><circle r="14"/><circle r="11"/><path d="M0-19L3-3 19 0 3 3 0 19-3 3-19 0-3-3z"/><path d="M0-19L3-3-3 3 0 19M19 0L3 3-3-3-19 0" fill="currentColor" stroke="none"/></g>`;
function shipSvg(s, cls = '') { // الباخرة من الفوق، راسها لليمين
  const L = s.len * 10, guns = Array.from({ length: Math.max(1, s.len - 2) }, (_, i) => 9 + i * 10 + (i ? 6 : 0)).filter(x => x < L - 9);
  return `<g transform="translate(${s.c * 10} ${s.r * 10})${s.v ? ' rotate(90) translate(0 -10)' : ''}" class="${cls}">
<path d="M1.5 3Q1.5 1.6 3 1.6H${L - 8}Q${L - 3} 2.4 ${L - .8} 5 ${L - 3} 7.6 ${L - 8} 8.4H3Q1.5 8.4 1.5 7z" fill="${cls === 'down' ? '#5b2a22' : '#3d5563'}" stroke="${cls === 'pick' ? '#b3155f' : '#12303f'}" stroke-width="${cls === 'pick' ? 1.4 : .6}"/>
<path d="M4 3.2H${L - 8.5}L${L - 4} 5 ${L - 8.5} 6.8H4z" fill="${cls === 'down' ? '#8a4032' : '#8aa3ae'}"/>
<rect x="${L / 2 - 3}" y="3" width="5.5" height="4" rx=".8" fill="#f6ecd0" stroke="#12303f" stroke-width=".4"/>
${guns.filter(x => Math.abs(x - L / 2) > 4).map(x => `<circle cx="${x}" cy="5" r="1.4" fill="#12303f"/><path d="M${x} 5h4" stroke="#12303f" stroke-width=".8"/>`).join('')}</g>`;
}
const rocket = `<g class="rocket"><path d="M0 4L-1.6 0V-6Q0-10 1.6-6V0z" fill="#b3155f"/><path d="M-1-6h2L0-13z" fill="#ffb01f" transform="translate(0 -3)"/></g>`;
const at = (i, n) => `translate(${i % n * 10 + 5} ${Math.floor(i / n) * 10 + 5})`;
const hitSvg = (i, n, isNew) => `<g transform="${at(i, n)}"${isNew ? ' class="new"' : ''}><path class="boom" d="M0-4.6L1.2-1.8 4-3 2.6-.3 4.8 1.4 1.9 1.7 1.6 4.6-.4 2.4-3.2 4-2.4 1.1-4.8-.2-2-1.2-2.6-4-.6-2.3z" fill="#e8431f" stroke="#ffcf3f" stroke-width=".8"/>${isNew ? rocket : ''}</g>`;
const missSvg = (i, n, dark, isNew) => `<g transform="${at(i, n)}"${isNew ? ' class="new"' : ''}><g class="boom" fill="none" stroke="${dark ? '#fff' : '#12303f'}"><circle r="3.1" stroke-width=".6" opacity=".6"/><circle r="1.3" stroke-width=".9" fill="${dark ? '#fff' : '#12303f'}"/></g>${isNew ? rocket : ''}</g>`;

/* side: من view. ships: البواخر اللي يبانو. mode: aim / place / '' */
function map(key, side, ships, mode, dark) {
  const n = v.size, N = n * 10, M = 8, full = N + M * 2, isNew = c => prev && prev.g === v.g && prev.n < v.n && v.last && v.sides[v.last.to].id === side.id && v.last.cell === c;
  const grid = Array.from({ length: n + 1 }, (_, i) => `M${i * 10} 0V${N}M0 ${i * 10}H${N}`).join('');
  const lbl = Array.from({ length: n }, (_, i) => { const f = `fill="${i % 2 ? '#12303f' : '#fff'}" font-size="6" text-anchor="middle"`, A = String.fromCharCode(65 + i), p = i * 10 + 5;
    return `<text x="${p}" y="-2" ${f}>${A}</text><text x="${p}" y="${N + 6}" ${f}>${A}</text><text x="-4" y="${p + 2}" ${f}>${i + 1}</text><text x="${N + 4}" y="${p + 2}" ${f}>${i + 1}</text>`; }).join('');
  const edge = Array.from({ length: n }, (_, i) => i % 2 ? '' : `M${i * 10} ${-M}h10v${M}h-10zM${i * 10} ${N}h10v${M}h-10zM${-M} ${i * 10}h${M}v10h${-M}zM${N} ${i * 10}h${M}v10h${-M}z`).join('');
  const sunkShips = side.ships.length && v.ph !== 'end' ? side.ships : [];
  const isDown = s => side.fleet && cellsOf(s, n).every(c => side.hits.includes(c));
  const svg = `<svg viewBox="${-M} ${-M} ${full} ${full}" aria-hidden="true" style="color:${dark ? '#8fc4d6' : '#2f7f99'}">
<rect x="${-M}" y="${-M}" width="${full}" height="${full}" fill="#fff"/><path d="${edge}" fill="#12303f"/>
<svg x="0" y="0" width="${N}" height="${N}" viewBox="0 0 100 100"><rect width="100" height="100" fill="${dark ? '#14566e' : '#a5d8e6'}"/>
<path d="M0 0H34Q40 14 24 22T14 40 0 48zM100 100H58Q56 88 70 82T84 64 100 58z" fill="${dark ? '#1b6680' : '#c3e7ef'}"/><path d="M0 0H20Q24 8 14 13T7 24 0 28zM100 100H74Q74 93 83 90T92 78 100 74z" fill="${dark ? '#23758f' : '#def3f6'}"/>
<g transform="translate(72 27)" opacity=".55">${compass}</g>
<g fill="none" stroke="currentColor" stroke-width=".5" opacity=".8"><path d="M22 66q3-3 6 0t6 0 6 0M44 44q3-3 6 0t6 0 6 0M12 86q3-3 6 0t6 0"/></g></svg>
<path d="${grid}" stroke="${dark ? '#fff' : '#12303f'}" stroke-width=".35" opacity=".4"/>${lbl}
<g id="${key}-ships">${(ships || sunkShips).map((s, i) => shipSvg(s, mode === 'place' && i === sel ? 'pick' : isDown(s) ? 'down' : '')).join('')}</g>
${side.miss.map(c => missSvg(c, n, dark, isNew(c))).join('')}${side.hits.map(c => hitSvg(c, n, isNew(c))).join('')}
${mode === 'aim' && aim !== null ? `<g transform="${at(aim, n)}" fill="none" stroke="#ffcf3f" stroke-width="1.1"><circle r="4"/><path d="M0-6.5v4M0 6.5v-4M-6.5 0h4M6.5 0h-4"/></g>` : ''}</svg>`;
  let cells = '';
  if (mode) {
    const occ = {}; if (mode === 'place') ships.forEach((s, i) => cellsOf(s, n).forEach(c => occ[c] = i));
    const p = 100 / full, used = new Set([...side.hits, ...side.miss]);
    cells = `<div class="cells" data-map="${mode}" style="inset:${M * p}%;grid-template:repeat(${n},1fr)/repeat(${n},1fr)">${Array.from({ length: n * n }, (_, c) => mode === 'aim'
      ? `<button id="a${c}" data-cell="${c}" aria-label="${cellName(c, n)}${used.has(c) ? side.hits.includes(c) ? '، مقيوسة' : '، ماء' : ''}"${used.has(c) || v.turn !== me() || want ? ' disabled' : ''}${aim === c ? ' aria-pressed="true"' : ''}></button>`
      : `<button id="p${c}" data-cell="${c}" class="${occ[c] !== undefined ? 'grab' : ''}" aria-label="${cellName(c, n)}${occ[c] !== undefined ? `، باخرة تاع ${ships[occ[c]].len}` : ''}"></button>`).join('')}</div>`;
  }
  // الخانة ما تصغرش على 30px إذا نلعبو فيها
  return `<div class="pane" id="${key}"><div class="map"${mode && n > 10 ? ` style="width:${Math.round(full * 3)}px"` : ''}>${svg}${cells}</div></div>`;
}

/* ---------- قطع الشاشة ---------- */
const btn = (d, t, c = 'btn', x = '') => `<button class="${c}" data-do="${d}" ${x}>${t}</button>`;
const nm = t => `<bdi>${esc(v.sides[t].name)}</bdi>`;
const HERO = `<svg class="hero" viewBox="0 0 400 210" aria-hidden="true"><rect width="400" height="210" rx="10" fill="#a5d8e6"/><path d="M0 60Q90 30 150 64T300 40 400 66V210H0z" fill="#c3e7ef"/><g transform="translate(330 58) scale(2.1)" color="#2f7f99" opacity=".7">${compass}</g><path d="M60 118H322L352 96H372L340 168H92Q66 150 60 118z" fill="#3d5563"/><path d="M78 146H350L340 168H92Q82 160 78 146z" fill="#b3155f"/><path d="M130 118V92H250V118zM156 92V68H222V92z" fill="#f6ecd0" stroke="#12303f" stroke-width="4"/><path d="M178 68V34h20v34z" fill="#12303f"/><path d="M178 46h20" stroke="#b3155f" stroke-width="8"/><g fill="#12303f"><circle cx="152" cy="105" r="5"/><circle cx="176" cy="105" r="5"/><circle cx="200" cy="105" r="5"/><circle cx="224" cy="105" r="5"/><path d="M262 118v-14q14-14 28 0v14zM284 100l40-16 3 7-38 17zM116 118v-14q-14-14-28 0v14zM94 100L54 84l-3 7 38 17z"/></g><path d="M0 164q17-14 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0V200q0 10-10 10H10q-10 0-10-10z" fill="#14566e"/><path d="M0 188q17-12 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0" fill="none" stroke="#8fc4d6" stroke-width="3"/></svg>`;
const nameField = `<label class="f" for="name">اسم الفريق ولا اللاعب<input class="field" id="name" maxlength="16" autocomplete="off" required placeholder="القراصنة" value="${esc(store.get('name') || '')}"></label>`;
const seg = (name, legend, opts, on) => `<fieldset><legend>${legend}</legend><div class="seg">${opts.map(([val, t]) => `<label><input type="radio" name="${name}" value="${val}"${val === on ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
const score = () => `<div class="score">${v.sides.map((x, t) => { const lost = x.fleet.filter(f => f[1]).length, left = x.fleet.length - lost, dead = x.out || !left;
  return `<div class="side${v.ph === 'play' && v.turn === t ? ' on' : ''}${dead ? ' dead' : ''}"><b>${nm(t)}${t === me() ? ' (نتوما)' : ''}</b><div class="nums"><span class="lost"><strong>${lost}</strong>غرقت</span><span><strong>${left}</strong>باقية</span></div>
<div class="fleet" aria-hidden="true">${x.fleet.map(([l, down]) => `<i${down ? ' class="x"' : ''} style="width:${l * 6}px"></i>`).join('')}</div>${x.out ? '<p class="small">خرجو من اللعبة</p>' : ''}</div>`; }).join('')}</div>`;
function lastText() {
  const L = v.last; if (!L) return '';
  const c = `<bdi dir="ltr">${cellName(L.cell, v.size)}</bdi>`, mineShot = L.by === me(), onUs = L.to === me(), n = v.sides.length > 2 && !onUs ? ` عند ${nm(L.to)}` : '';
  const who = mineShot ? 'ضربتو' : `${nm(L.by)} ضربو`;
  return `${who} ${c}${n}: ${L.res === 'miss' ? 'جات في الماء' : L.res === 'hit' ? 'قاست باخرة!' : L.dead ? 'غرقت آخر باخرة!' : `غرقت باخرة تاع ${L.len}!`}`;
}
const drops = () => S ? v.sides.map((x, t) => t !== me() && !x.out && !live(x.id) ? `<div class="crew"><span>${nm(t)} ماشي متصلين</span>${btn('drop', 'خرجهم', 'link', `data-t="${t}"`)}</div>` : '').join('') : '';

const P = {
  start: () => `<div class="center">${HERO}<h1>حرب البواخر</h1><p>خبيو بواخركم في البحر، وغرقو بواخر الخصم قبل ما يغرقكم.</p></div>
<form id="new">${nameField}
${seg('size', 'قياس البحر', [[10, '10 × 10'], [15, '15 × 15'], [20, '20 × 20']], 10)}
${seg('count', 'شحال من فريق', [[2, '2'], [3, '3'], [4, '4']], 2)}<button class="btn">أنشئ لعبة</button></form>
${store.get('host') ? btn('resume', 'كمل اللعبة اللي حبست', 'link') : ''}
<ol class="steps"><li>هاتف واحد لكل فريق ولا لاعب. ابعث الرابط للخصم.</li><li>كل واحد يستف بواخرو في بحرو، والخصم ما يشوفهمش.</li><li>صاروخ واحد في كل دور. اللي يغرق كامل البواخر يربح.</li></ol><p class="small">بحر 20 × 20 يطول بزاف. ابداو بـ 10 × 10.</p>`,
  wait: () => `<div class="center">${HERO}<h1>حرب البواخر</h1><p>راني نحوس على اللعبة…</p></div>`,
  join: () => `<div class="center">${HERO}<h1>حرب البواخر</h1><p>${v.sides.length ? `${nm(0)} يستناو فيكم في البحر.` : ''}</p></div><form id="join">${nameField}<button class="btn"${want ? ' disabled' : ''}>${want ? 'استنى…' : 'ادخل للمعركة'}</button></form>`,
  full: () => `<div class="center">${HERO}<h1>كامل البلايص عامرين</h1><p>كي تبدا المعركة، تقدرو تتفرجو من هنا.</p></div>`,
  lobby: () => { const full = v.sides.length === v.count; return `<div class="center"><h1>${full ? 'كامل واجدين' : 'نستناو في الخصم'}</h1>${S && !full ? `<div class="qr">${qr()}</div>${btn('share', 'ابعث الرابط')}<p class="small">أول واحد يدخل ياخذ البلاصة، وحتى واحد آخر ما يقدر يدخل في فريقو.</p>` : ''}</div>
<div>${v.sides.map((x, t) => `<div class="crew"><span>${nm(t)}${t === me() ? ' (نتوما)' : ''}</span>${S && t !== me() ? btn('drop', 'خرجهم', 'link', `data-t="${t}"`) : ''}</div>`).join('')}</div>
${S ? btn('begin', 'ستفو البواخر', 'btn', full ? '' : 'disabled') + '<p class="small">خلي هذي الصفحة محلولة في هاتفك حتى تكمل اللعبة.</p>' : '<p>كي يبدا اللي دار اللعبة، تستفو بواخركم.</p>'}`; },
  place: () => { const t = me(), x = v.sides[t];
    if (t < 0) return P.full();
    if (x.ready || want) return `<div class="say"><h2>بواخركم في البحر</h2><p>نستناو في ${v.sides.filter(s => !s.ready && s !== x).map(s => `<bdi>${esc(s.name)}</bdi>`).join(' و ') || 'الجواب'}</p></div>${map('sea', x, mine?.ships || [], '', false)}${drops()}`;
    return `<h1>ستفو بواخركم</h1><p>جر الباخرة باش تحركها، واضغط عليها باش تدورها.</p>${map('sea', x, fleet(), 'place', false)}<div class="row">${btn('turn', 'دور الباخرة', 'link')}${btn('mix', 'خلطهم', 'link')}</div>${btn('ready', 'واجدين!')}${drops()}`; },
  play: () => { const t = me(), my = t >= 0 && v.turn === t, foes = v.sides.map((_, i) => i).filter(i => i !== t && !dead(i));
    if (!foes.includes(target)) { target = foes[0]; aim = null; }
    const out = t >= 0 && dead(t);
    return `${score()}<div class="say${my ? ' go' : ''}" role="status"><h2>${my ? 'دوركم، اضربو!' : `دور ${nm(v.turn)}`}</h2><p>${lastText() || (my ? 'اختارو خانة في بحر الخصم.' : 'شدو رواحكم.')}</p></div>
${foes.length > 1 ? `<fieldset><legend>${my ? 'شكون تضربو؟' : 'بحر شكون تشوفو؟'}</legend><div class="seg">${foes.map(i => `<label><input type="radio" name="target" id="t${i}" value="${i}"${i === target ? ' checked' : ''}><span>${nm(i)}</span></label>`).join('')}</div></fieldset>` : ''}
${map('foe' + target, v.sides[target], null, 'aim', true)}
${t >= 0 && !out ? btn('fire', !my ? 'استناو دوركم' : want ? 'الصاروخ راه رايح…' : aim === null ? 'اختارو خانة' : `اضرب <bdi dir="ltr">${cellName(aim, v.size)}</bdi>`, 'btn', my && aim !== null && !want ? '' : 'disabled') : ''}
${t >= 0 ? `<div class="mini">${map('sea', v.sides[t], mine?.g === v.g ? mine.ships : null, '', false)}<div><h2>بحركم</h2><p>${out ? 'غرقت كامل بواخركم. تقدرو تكملو تتفرجو.' : 'الخصم ما يشوفش بواخركم، يشوف غير وين ضرب.'}</p></div></div>` : '<p>راكم تتفرجو برك.</p>'}${drops()}`; },
  end: () => { const w = v.win, t = me(), shots = v.sides.map((_, i) => v.sides[i].hits.length + v.sides[i].miss.length).reduce((a, b) => a + b, 0);
    return `<div class="center">${HERO}<h1>${t === w ? 'ربحتو المعركة!' : `ربحو ${nm(w)}!`}</h1><p>${lastText()} <span>المعركة كاملة: ${shots} صاروخ.</span></p></div>${score()}
<div class="say"><h2>العقوبة</h2><p>${DARES[shots % DARES.length]}</p></div>${S ? btn('again', 'معركة أخرى') : '<p>اللي دار اللعبة يقدر يبدا معركة أخرى.</p>'}
${v.sides.map((x, i) => `<h2>بحر ${nm(i)}</h2>${map('end' + i, x, x.ships, '', false)}`).join('')}${S ? btn('home', 'لعبة جديدة بإعدادات أخرى', 'link') : ''}`; },
  moved: () => `<div class="center">${HERO}<h2>اللعبة محلولة في صفحة أخرى</h2><p>كمل اللعب في الصفحة الجديدة. باش تدخل كخصم، استعمل هاتف آخر.</p></div>`
};
const dead = i => v.sides[i].out || v.sides[i].fleet.every(f => f[1]);
let qrFor = '', qrSvg = '';
function qr() { if (qrFor !== room) { const q = qrcode(0, 'M'); q.addData(link()); q.make(); qrSvg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); qrFor = room; } return qrSvg; }
function fleet() { // بواخري في هذي اللعبة، تتخلق مخلطة أول مرة
  if (mine?.g !== v.g || !fleetOk(mine.ships, v.size)) { mine = { g: v.g, ships: randomFleet(v.size) }; sel = 0; store.set('mine-' + room, mine); }
  return mine.ships;
}
function setShip(i, want) { const s = nearest(mine.ships, i, want, v.size); if (!s) return; sel = i; mine.ships = mine.ships.map((x, k) => k === i ? s : x); store.set('mine-' + room, mine); paint(); }

/* ---------- الرسم ---------- */
function paint() {
  const t = me();
  const name = moved ? 'moved' : !room ? 'start' : !v ? 'wait' : v.ph === 'lobby' && t < 0 ? v.sides.length < v.count ? 'join' : 'full' : v.ph;
  if (name === 'place' && t >= 0 && !v.sides[t].ready && !want) fleet();
  const k = JSON.stringify([name, v && { ...v, on: 0 }, want, S && v?.sides.map(x => live(x.id)), sel, aim, target, mine]);
  if (k === lastKey) return; lastKey = k;
  if (prev && v && (prev.n !== v.n || prev.g !== v.g)) aim = null;
  const here = name + (v?.g || 0), same = here === lastAt, focus = document.activeElement?.id;
  const typed = [...app.querySelectorAll('input.field')].map(e => [e.id, e.value]), panes = [...app.querySelectorAll('.pane')].map(e => [e.id, e.scrollLeft, e.scrollTop]);
  app.innerHTML = P[name]();
  if (same || name === 'full' || name === 'join') for (const [i, val] of typed) if ($(i)) $(i).value = val;
  if (same) { for (const [i, x, y] of panes) if ($(i)) { $(i).scrollLeft = x; $(i).scrollTop = y; } if (focus) $(focus)?.focus({ preventScroll: true }); } else scrollTo(0, 0);
  if (prev && v && v.g === prev.g && v.n > prev.n && v.last) {
    const L = v.last;
    beep(900, .4, 0, 'sine');
    if (L.res === 'miss') beep(260, .25, .45, 'sine'); else { beep(110, .5, .45, 'sawtooth'); if (L.res === 'sunk') beep(70, .9, .7, 'sawtooth'); if (L.to === t) try { navigator.vibrate?.(L.res === 'sunk' ? [200, 80, 400] : 200); } catch {} }
    if (v.ph === 'end') [523, 659, 784, 1046].forEach((h, i) => beep(h, .3, 1.2 + i * .15));
  }
  prev = v; lastAt = here;
}

/* ---------- الأزرار ---------- */
const DO = {
  resume() { const h = store.get('host'); room = h.room; hostNow(h.S); open(); paint(); },
  home() { location.href = location.href.split('#')[0]; },
  async share(b) { const u = link(); try { if (navigator.share) await navigator.share({ text: 'حرب البواخر: ادخلو نتحاربو في البحر', url: u }); else { await navigator.clipboard.writeText(u); b.textContent = 'تنسخ الرابط'; } } catch (x) { if (x.name !== 'AbortError') b.insertAdjacentHTML('afterend', `<p class="note" dir="ltr">${esc(u)}</p>`); } },
  drop(b) { if (drop(S, +b.dataset.t)) push(); },
  begin() { if (S.sides.length === S.count && toPlace(S)) push(); },
  again() { if (S.ph === 'end' && toPlace(S)) push(); },
  mix() { mine.ships = randomFleet(v.size); store.set('mine-' + room, mine); paint(); },
  turn() { const s = mine.ships[sel]; setShip(sel, { ...s, v: !s.v }); },
  ready() { ask({ t: 'ships', g: v.g, ships: mine.ships }); },
  fire() { if (aim !== null && v.turn === me() && !want) ask({ t: 'shoot', g: v.g, n: v.n, to: target, cell: aim }); }
};
let dragged = false;
app.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (b) return DO[b.dataset.do](b);
  const c = e.target.closest('[data-cell]'); if (!c) return;
  const cell = +c.dataset.cell;
  if (c.parentNode.dataset.map === 'aim') { aim = cell; return paint(); }
  if (dragged) { dragged = false; return; }
  const i = mine.ships.findIndex(s => cellsOf(s, v.size).includes(cell));
  if (i < 0) setShip(sel, { ...mine.ships[sel], r: Math.floor(cell / v.size), c: cell % v.size }); else setShip(i, { ...mine.ships[i], v: !mine.ships[i].v });
});
app.addEventListener('pointerdown', e => {
  dragged = false;
  const c = e.target.closest('[data-map=place] .grab'); if (!c || !e.isPrimary) return;
  const n = v.size, box = c.parentNode.getBoundingClientRect(), i = mine.ships.findIndex(s => cellsOf(s, n).includes(+c.dataset.cell)), s0 = mine.ships[i];
  let to = null;
  const step = p => ({ r: Math.round((p.clientY - e.clientY) / (box.height / n)), c: Math.round((p.clientX - e.clientX) / (box.width / n)) });
  const move = p => { if (p.pointerId !== e.pointerId) return; const d = step(p); if (!to && !d.r && !d.c) return;
    to = nearest(mine.ships, i, { ...s0, r: s0.r + d.r, c: s0.c + d.c }, n); if (!to) return;
    const g = $('sea-ships').children[i], tmp = document.createElementNS('http://www.w3.org/2000/svg', 'g'); tmp.innerHTML = shipSvg(to, 'pick'); g.replaceWith(tmp.firstElementChild); };
  const end = p => { if (p.pointerId !== e.pointerId) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    if (to) { dragged = true; setTimeout(() => dragged = false, 80); lastKey = ''; p.type === 'pointerup' ? setShip(i, to) : paint(); } };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
app.addEventListener('change', e => { if (e.target.name === 'target') { target = +e.target.value; aim = null; paint(); } });
app.addEventListener('submit', e => {
  e.preventDefault(); const name = $('name').value.trim(); if (!name) return; store.set('name', name);
  if (e.target.id === 'join') return ask({ t: 'join', name });
  const f = new FormData(e.target); room = Net.newRoom(); id = myId();
  const s = newGame(+f.get('size'), +f.get('count')); join(s, id, name); hostNow(s); store.set('host', { room, S }); open(); paint();
});

/* ---------- البداية ---------- */
const h = store.get('host');
if (room && h?.room === room) hostNow(h.S);
if (room) open();
paint();
}
