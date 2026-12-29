{
const app=document.getElementById('app'), netbar=document.getElementById('net');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const MIC=`<svg class="hero" viewBox="0 0 280 260" aria-hidden="true"><circle cx="140" cy="130" r="124" fill="#11298a"/><path d="M140 6a124 124 0 0 1 107 62L140 130zM254 180a124 124 0 0 1-92 72L140 130zM33 192A124 124 0 0 1 20 98l120 32z" fill="#2a55e6"/><g transform="rotate(24 140 130)"><path d="M118 120h44l-9 118a13 13 0 0 1-26 0z" fill="#0d1538"/><path d="M146 120h16l-9 118a13 13 0 0 1-9 12z" fill="#26326b"/><rect x="108" y="104" width="64" height="24" rx="8" fill="#f0483e"/><path d="M150 104h14a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8h-14z" fill="#b52c24"/><circle cx="140" cy="62" r="48" fill="#ffd02e"/><path d="M160 18a48 48 0 0 1-32 90 60 60 0 0 0 32-90z" fill="#e89f0c"/><path d="M96 48h88M93 66h94M100 84h80M118 20v86M140 14v96M162 20v86" stroke="#0d1538" stroke-width="3" opacity=".45"/><path d="M108 44q8-18 24-22" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/></g></svg>`;
const DARES=['الفريق الخاسر يصفق دقيقة كاملة للرابحين.','الفريق الخاسر يغني أغنية يختاروها الرابحين.','واحد من الخاسرين يقلد مذيع الأخبار ويعلن الخسارة.','الفريق الخاسر يحضر القهوة للجميع.','كل واحد من الخاسرين يمدح لاعب من الفريق الرابح.'];
const store={get(k){try{return JSON.parse(localStorage['top2-'+k])}catch{return null}},set(k,v){try{localStorage['top2-'+k]=JSON.stringify(v)}catch{}}};
let ac;const beep=(f,d=.12,w=0,type='triangle')=>{try{ac??=new AudioContext;ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+w;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch{}};
const awake=()=>{try{navigator.wakeLock?.request('screen').catch(()=>{})}catch{}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)awake()});
document.addEventListener('pointerdown',awake,{once:true});

const hash=new URLSearchParams(location.hash.slice(1));
let room=hash.get('r'), team=hash.has('t')?(hash.get('t')==='1'?1:0):null;
let S=null, v=null, link=null, lastKey='', was=null;
const host=()=>S!==null, solo=()=>!!S?.solo;
// صفحات Claude ما تخليش الهواتف تترابط، تما نلعبو بهاتف واحد برك
const ONLINE=!!globalThis.Net&&isSecureContext;
const url=t=>`${location.href.split('#')[0]}#r=${room}&t=${t}`;
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// الأسئلة اللي تلعبو تروح للأخير، باش السهرة الجاية ما تتعاودش
const freshOrder=()=>{const seen=store.get('seen')||[];const all=mix(QUESTIONS.map((_,i)=>i));return[...all.filter(i=>!seen.includes(i)),...seen]};

const name=t=>`<i class="tag g${t}">${esc(v.names[t])}</i>`;
const score=()=>`<div class="score">${[0,1].map(t=>`<div${v.q&&v.turn===t?' class="turn"':''}><span>${esc(v.names[t]||'الفريق '+(t+1))}</span><b>${v.score[t]}</b></div>`).join('')}</div>`;
const label=()=>`الجولة ${v.round} من ${ROUNDS}${v.mult>1?'، والنقاط دوبل!':''}`;
const q=(text,who)=>`<div class="q"><small>${label()}</small><p>سؤال ${name(v.turn)}${who}</p><h2>${esc(text)}</h2></div>`;
const xs=()=>`<div class="xs" role="img" aria-label="الأغلاط: ${v.x} من ${MAXX}">${[0,1,2].map(i=>`<svg viewBox="0 0 40 40" class="${i<v.x?'on':''}"><path d="M9 9l22 22M31 9L9 31"/></svg>`).join('')}</div>`;
// tap: لوحة المنشط، يشوف الأجوبة ويفتحها بالضغط
const board=tap=>`<ol class="board">${v.board.map((b,i)=>{
  const text=tap?cur(S)[1][i]:b.a, cls=b.open?'on':text===null?'':'late';
  const inner=`<em>${i+1}</em><span>${text===null?'':esc(text)}</span><b>${b.p}</b>`;
  return`<li class="${cls}${was&&b.open&&!was[i]?' new':''}">${tap?`<button data-do="slot" data-i="${i}" aria-pressed="${b.open}"${!b.open&&v.x>=MAXX?' disabled':''}>${inner}</button>`:`<div>${inner}</div>`}</li>`}).join('')}</ol>`;
const end=()=>{const[a,b]=v.score,w=a===b?-1:a>b?0:1;return`<div class="center" style="display:grid;gap:16px;justify-items:center">${MIC}<h1>${w<0?'تعادل!':`ربح ${esc(v.names[w])}!`}</h1><p class="big" style="font-size:34px"><bdi>${esc(v.names[0])}</bdi> ${a}، <bdi>${esc(v.names[1])}</bdi> ${b}</p><div class="box" style="width:100%"><b>${w<0?'ما كاش خاسر، يعني كامل تتعاقبو':'العقوبة'}</b><p>${DARES[(a+b)%DARES.length]}</p></div></div>`};
const wait=(t,p='')=>`<div class="box center"><h2>${t}</h2>${p&&`<p>${p}</p>`}</div>`;
const over=()=>v.x>=MAXX||v.board.every(b=>b.open);

const H={
lobby:()=>S.solo?`<div class="center" style="display:grid;gap:12px;justify-items:center">${MIC}<h1>أشهر الأجوبة</h1></div><form id="names">${[0,1].map(t=>`<label for="n${t}"><b>اسم الفريق ${t+1}</b></label><input class="field" id="n${t}" maxlength="18" autocomplete="off" required>`).join('')}<button class="btn">ابداو اللعبة</button></form>`
:`<div class="center" style="display:grid;gap:10px;justify-items:center">${MIC}<h1>أشهر الأجوبة</h1><p>ابعث لكل فريق الليان تاعو. تبدا اللعبة كي يدخلو في زوج.</p></div>
${[0,1].map(t=>`<div class="box g${t}"><div class="send"><span>${v.names[t]?`${esc(v.names[t])} راهم هنا`:`الفريق ${t+1}: راني نستنى`}</span><button class="link" data-do="share" data-t="${t}">ابعث الليان</button></div></div>`).join('')}`,
ready:()=>`${score()}${q(cur(S)[0],'، تشوفو أنت برك')}<button class="btn" data-do="start">اقراه بالصوت وافتح اللوحة</button><button class="link" data-do="swap">بدل السؤال</button>`,
play:()=>S.solo?.show?`${score()}${q(v.q,'')}${xs()}${board()}<button class="btn" data-do="show">رجعو الهاتف للمنشط</button>`
:`${score()}${q(v.q,'')}${xs()}<p>${over()?'كمل الدور. اكشف واش بقا.':'كي يقولو جواب كاين، اضغط عليه. ضغطة ثانية ترجعو.'}</p>${board(true)}
${over()?'<button class="btn" data-do="finish">اكشف الباقي</button>':'<button class="btn bad" data-do="wrong">غلط!</button>'}
<div class="row">${v.x?'<button class="link" data-do="unwrong">نحي غلطة</button>':''}${S.solo?'<button class="link" data-do="show">وري اللوحة للفرق</button>':''}${over()?'':'<button class="link" data-do="finish">كمل الدور</button>'}</div>`,
done:()=>`${score()}${q(v.q,'')}${board()}<button class="btn" data-do="next">${S.n===TURNS-1?'شكون ربح؟':`دور ${esc(v.names[1-v.turn])}`}</button>`,
end:()=>`${end()}<button class="btn" data-do="again">ماتش جديد بنفس الفرق</button>`,
};
const T={
lobby:()=>v.names[team]?`<div class="center" style="display:grid;gap:16px;justify-items:center">${MIC}<h1>${esc(v.names[team])}</h1><p>راكم داخل. نستناو الفريق الآخر.</p></div>`
 :`<div class="center" style="display:grid;gap:12px;justify-items:center">${MIC}<h1>أشهر الأجوبة</h1></div><form id="join"><label for="name"><b>واش سميتو فريقكم؟</b></label><input class="field" id="name" maxlength="18" autocomplete="off" required><button class="btn">ادخلو</button></form>`,
ready:()=>`${score()}${wait(v.turn===team?'السؤال الجاي ليكم!':`السؤال الجاي لـ ${esc(v.names[v.turn])}`,label())}`,
play:()=>`${score()}${q(v.q,'')}${xs()}${board()}<p class="hint">${v.turn===team?'دوركم! قولو الجواب للمنشط بالصوت.':'ماشي دوركم. اسكتو وما تعاونوهمش!'}</p>`,
done:()=>`${score()}${q(v.q,'')}${board()}`,
end,
};
const START=()=>`<div class="center" style="display:grid;gap:14px;justify-items:center">${MIC}<h1>أشهر الأجوبة</h1><p>خمنو واش يجاوبو أغلب الناس. الجواب الأشهر فيه نقاط كثر.</p></div>
${ONLINE?'<button class="btn" data-do="host">كل فريق بهاتفه، أنا المنشط</button>':''}
<button class="btn" data-do="one">هاتف واحد عند المنشط</button>
${store.get('host')?'<button class="link" data-do="resume">كمل الماتش اللي حبس</button>':''}
<ol class="steps"><li>كل جولة فيها سؤال لكل فريق، ولوحة فيها من 4 إلى 7 أجوبة مغلوقة.</li><li>الفريق يقول أجوبة بالصوت، والمنشط يفتح الصحيحة. 3 أغلاط ويكمل الدور.</li><li>${ROUNDS} جولات، والأخيرة نقاطها دوبل.</li></ol>
<p style="text-align:center;font-size:15px">ترتيب الأجوبة ونقاطها تقدير تاعنا، ماشي سبر آراء حقيقي.</p>`;

function paint(){
  if(!v){document.body.className=team===null?'':'t'+team;app.innerHTML=room?wait('راني ندخل للعبة…'):START();return}
  document.body.className=S?.solo?.show&&v.ph==='play'?'t'+v.turn:host()?'':'t'+team;
  // ما نعاودوش الرسم إذا ما تبدل والو، باش الكتابة ما تتمحاش
  const key=JSON.stringify([v,host()?[S.order[S.n],S.solo]:0]);
  if(key===lastKey)return;
  const keep=[...app.querySelectorAll('input')].map(i=>[i.id,i.value]),act0=document.activeElement,f=act0?.id,fi=act0?.dataset?.i,at=v.ph+v.n+!!S?.solo?.show,same=paint.ph===at;
  const old=paint.v;
  was=old?.board&&old.n===v.n?old.board.map(b=>b.open):null;
  lastKey=key;app.innerHTML=(host()?H:T)[v.ph]();
  if(same){for(const[id,x]of keep){const e=document.getElementById(id);if(e)e.value=x}(f?document.getElementById(f):fi?app.querySelector(`[data-i="${fi}"]`):null)?.focus()}else scrollTo(0,0);
  if(was&&v.board){const n=b=>b.filter(Boolean).length;if(n(v.board.map(b=>b.open))>n(was)){beep(660);beep(990,.25,.12)}if(v.x>old.x){beep(140,.5,0,'sawtooth');try{navigator.vibrate?.(300)}catch{}}}
  if(v.ph==='end'&&old?.ph!=='end')[523,659,784,1046].forEach((x,i)=>beep(x,.3,i*.15));
  paint.ph=at;paint.v=v;
}
function push(){store.set('host',{room,S});v=pub(S);link.publish(v);paint()}
function apply(type,...a){act[type](S,...a);push()}
function onAction(m){ // كلش يجي من هاتف آخر، نتأكدو منو
  if(m?.t==='join'&&(m.team===0||m.team===1)&&typeof m.name==='string'&&!S.names[m.team])apply('join',m.team,m.name);
}
let pending=null; // نعاودو نبعثو حتى المنشط يأكد
function onState(x){v=x;if(x.names[team])pending=null;paint()}
const send=m=>{pending={...m,team};link.send(pending)};
setInterval(()=>{if(pending)link.send(pending)},3000);
setInterval(()=>{if(host()&&link){v=pub(S);link.publish(v)}},2500);

// الرسائل تقدر توصل مخلطة من زوج سيرفرات، الرقم s يخلينا نرميو القديمة
let seq=0;
function open(){
  if(solo()){link={publish(){},send(){}};return}
  let net=null;const asHost=host(),put=m=>net?.send(m);
  link={publish:x=>put({s:seq=Math.max(seq+1,Date.now()),v:x}),send:put};
  Net.open({room,host:asHost,
    onMsg(m){if(asHost)m?.t==='hi'?link.publish(pub(S)):onAction(m);else if(m?.v&&m.s>seq){seq=m.s;onState(m.v)}},
    onStatus(n){netbar.hidden=n>0;if(n)asHost?link.publish(pub(S)):put({t:'hi'})}
  }).then(x=>{net=x;asHost?link.publish(pub(S)):put({t:'hi'})},()=>{netbar.hidden=false;netbar.textContent='هذا الموقع ما يقدرش يربط الهواتف'});
}
app.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='names'){[0,1].forEach(t=>act.join(S,t,document.getElementById('n'+t).value));push()}else if(e.target.id==='join'){const name=document.getElementById('name').value.trim();if(name)send({t:'join',name})}});
app.addEventListener('click',async e=>{
  const b=e.target.closest('[data-do]');if(!b)return;const d=b.dataset.do;
  if(d==='host'){room=Net.newRoom();S=newGame(freshOrder());open();push()}
  else if(d==='one'){S=newGame(freshOrder());S.solo={show:false};open();push()}
  else if(d==='show'){S.solo={show:!S.solo.show};push()}
  else if(d==='resume'){({room,S}=store.get('host'));open();push()}
  else if(d==='share'){const u=url(b.dataset.t),text=`أشهر الأجوبة: ليان الفريق ${+b.dataset.t+1}`;
    try{if(navigator.share)await navigator.share({text,url:u});else{await navigator.clipboard.writeText(u);b.textContent='تنسخ الليان'}}
    catch(x){if(x.name!=='AbortError')prompt('انسخ الليان',u)}}
  else if(d==='start'){store.set('seen',[...(store.get('seen')||[]).filter(i=>i!==S.order[S.n]),S.order[S.n]]);if(S.solo)S.solo={show:false};apply('start')}
  else if(d==='slot')apply('slot',+b.dataset.i)
  else if(d==='again'){const n=S.names,o=S.solo;S=newGame(freshOrder(),n);if(o)S.solo={show:false};push()}
  else apply(d);
});
paint();if(room&&team!==null)open();else if(room){room=null;paint()}
}
