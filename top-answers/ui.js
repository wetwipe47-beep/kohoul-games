{
const $=id=>document.getElementById(id), app=$('app'), netbar=$('net');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const digits=s=>String(s).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/\D/g,'');
const MIC=`<svg class="hero" viewBox="0 0 280 260" aria-hidden="true"><circle cx="140" cy="130" r="124" fill="#11298a"/><path d="M140 6a124 124 0 0 1 107 62L140 130zM254 180a124 124 0 0 1-92 72L140 130zM33 192A124 124 0 0 1 20 98l120 32z" fill="#2a55e6"/><g transform="rotate(24 140 130)"><path d="M118 120h44l-9 118a13 13 0 0 1-26 0z" fill="#0d1538"/><path d="M146 120h16l-9 118a13 13 0 0 1-9 12z" fill="#26326b"/><rect x="108" y="104" width="64" height="24" rx="8" fill="#f0483e"/><path d="M150 104h14a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8h-14z" fill="#b52c24"/><circle cx="140" cy="62" r="48" fill="#ffd02e"/><path d="M160 18a48 48 0 0 1-32 90 60 60 0 0 0 32-90z" fill="#e89f0c"/><path d="M96 48h88M93 66h94M100 84h80M118 20v86M140 14v96M162 20v86" stroke="#0d1538" stroke-width="3" opacity=".45"/><path d="M108 44q8-18 24-22" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/></g></svg>`;
const DARES=['الفريق الخاسر يصفق دقيقة كاملة للرابحين.','الفريق الخاسر يغني أغنية يختاروها الرابحين.','واحد من الخاسرين يقلد مذيع الأخبار ويعلن الخسارة.','الفريق الخاسر يحضر القهوة للجميع.','كل واحد من الخاسرين يمدح لاعب من الفريق الرابح.'];
const store={get(k){try{return JSON.parse(localStorage['top3-'+k])}catch{return null}},set(k,v){try{localStorage['top3-'+k]=JSON.stringify(v)}catch{}}};
const tab={get(k){try{return sessionStorage['top3-'+k]}catch{}},set(k,v){try{sessionStorage['top3-'+k]=v}catch{}}};
const awake=()=>{try{navigator.wakeLock?.request('screen').catch(()=>{})}catch{}};
document.addEventListener('visibilitychange',()=>{document.hidden?ac?.suspend():ac?.resume();if(!document.hidden&&(S||v)){awake();if(!S)hi()}});
document.addEventListener('pointerdown',awake,{once:true});
const rnd=n=>Array.from(crypto.getRandomValues(new Uint32Array(n)),x=>x%10).join('');

/* ---------- الحالة ---------- */
const SOLO=!globalThis.Net; // صفحات Claude ما تربطش الهواتف: هاتف واحد عند المنشط
let room=SOLO?'solo':/^#r=([a-z0-9]{12})$/.exec(location.hash)?.[1]||null;
let S=null;              // عند المنشط برك
let v=null, m=null;      // عند الفريق: واش يشوف، وآخر رسالة من المنشط
let team=null, net=null, note='', want=null, plea=null, clk=null, taking=null, page='', bk=null, was=null, lastKey='', lastAt='', prev=null;
const seenAt={};         // آخر مرة سمعنا بكل هاتف
const live=id=>Date.now()-(seenAt[id]||0)<15000;
const myId=t=>{const k='id-'+room+t;let id=store.get(k);if(!id){id=crypto.randomUUID();store.set(k,id)}return id};
const link=()=>location.href.split('#')[0]+'#r='+room;

/* ---------- الأصوات: في هاتف المنشط برك، باش الهواتف ما يتخالطوش. كل هاتف يقدر يبدل ---------- */
let ac=null, out=null, fear=null;
const loud=()=>store.get(S?'sound-host':'sound-team')??!!S;
document.addEventListener('pointerdown',()=>{try{if(!ac){ac=new AudioContext;out=ac.createDynamicsCompressor();out.connect(ac.destination)}ac.resume();scare()}catch{}},true);
// ثانية قبل كل صوت، فيها همس ما يتسمعش: الباف يفيق وما ياكلش البداية. wait: صوت يجي مور صوت آخر
const LEAD=1, hiss=()=>{for(const w of[0,.5])noise(ac,out,ac.currentTime+.02+w,.5,.003,200)};
const sfx=(name,wait=0)=>{if(!ac||!loud())return;if(!wait)hiss();SOUNDS[name](ac,out,ac.currentTime+.02+LEAD+wait)};
function scare(wait=0){ // موسيقى الرعب تخدم ما دام السؤال عند الخصم
  const on=!!ac&&loud()&&(S||v)?.ph==='steal';if(on===!!fear)return;
  if(!on){const{g,id}=fear;clearTimeout(id);g.gain.setTargetAtTime(0,ac.currentTime,.06);setTimeout(()=>g.disconnect(),500);fear=null;return}
  const g=ac.createGain();g.connect(out);const f=fear={g};
  const loop=()=>{const go=ac.state==='running';if(go)SOUNDS.scary(ac,g,ac.currentTime+.02);f.id=setTimeout(loop,go?9000:500)};
  if(!wait)hiss();f.id=setTimeout(loop,(LEAD+wait)*1000);
}

/* ---------- قراءة الأسماء بصوت الهاتف نفسه ---------- */
const NTH=['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'];
const synth=globalThis.speechSynthesis;let saying=0;
const hush=()=>{clearTimeout(saying);synth?.cancel()};
const called=n=>/^فريق(\s|$)/.test(n)?n:'فريق '+n;
const arabic=()=>synth?.getVoices().find(x=>/^ar\b|^ar_/i.test(x.lang));
arabic(); // بعض الهواتف تحمل قائمة الأصوات غير بعد أول طلب
function say(text,wait=0){hush();if(!synth)return;saying=setTimeout(()=>{const u=new SpeechSynthesisUtterance(text.replace(/ڨ/g,'ق').replace(/پ/g,'ب')),a=arabic();u.lang=a?.lang.replace('_','-')||'ar-SA';if(a)u.voice=a;u.rate=.95;synth.speak(u)},wait*1000)}

/* ---------- نسخة مشفرة عند هواتف الفرق، باش المنشط يقدر يبدل هاتفو برمزو ---------- */
const enc=new TextEncoder, keys={};
const key=code=>keys[code+room]??=crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveKey']).then(k=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('top'+room),iterations:200000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']));
const b64=u=>btoa(Array.from(u,c=>String.fromCharCode(c)).join('')), un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function seal(){const iv=crypto.getRandomValues(new Uint8Array(12)),{hist,...rest}=S;return b64(iv)+'.'+b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(S.hostCode),enc.encode(JSON.stringify(rest)))))}
async function unseal(x,code){try{const[a,b]=x.split('.').map(un64);return{hist:[],...JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a},await key(code),b)))}}catch{return null}}

/* ---------- الشبكة ---------- */
let seq=0, sealing=false, dirty=true;
async function publish(){ // ep: كل مرة لوحة المنشط تنفتح في بلاصة جديدة، القديمة تحبس
  if(!S||!net)return;
  net.send({ep:S.ep,s:seq=Math.max(seq+1,Date.now()),names:S.cfg.names,in:Object.fromEntries(Object.entries(S.phones).map(([id,p])=>[id,[p.team,p.k]])),deny:S.deny,clk:S.clock&&[left(S),!!S.clock.end,S.clock.cap],v:[view(S,0),view(S,1)],bk});
  if(dirty&&!sealing){sealing=true;dirty=false;try{bk=await seal()}finally{sealing=false}}
}
async function open(asHost){
  if(SOLO)return;
  net?.close();net=null;
  if(!globalThis.Net||!isSecureContext){netbar.hidden=false;netbar.textContent='هذا الموقع ما يقدرش يربط الهواتف';return}
  net=await Net.open({room,host:asHost,onMsg:x=>asHost?fromTeam(x):fromHost(x),onStatus:n=>{netbar.hidden=n>0;if(n)asHost?S?publish():ask():hi()}});
  asHost?S?publish():ask():hi();
}
const hi=()=>{if(!net||S)return;const id=team===null?null:myId(team);net.send(want?{t:'login',id,team,...want,ep:m?.ep}:{t:'hi',id,ep:m?.ep})};
function fromHost(x){
  if(x?.ask){const saved=bk||store.get('bk-'+room);if(saved)net.send({t:'bk',bk:saved});return}
  if(!x?.v||!Array.isArray(x.names)||x.ep<(m?.ep||0)||x.ep===m?.ep&&x.s<=m.s)return;
  m=x;clk=x.clk?{at:Date.now(),left:x.clk[0],run:x.clk[1],cap:x.clk[2]}:null;if(x.bk&&x.bk!==bk){bk=x.bk;store.set('bk-'+room,bk)}
  if(team!==null){
    const id=myId(team),me=x.in[id];
    if(me){want=null;note='';v={jk:[[],[]],arm:[],can:[],heard:[],...x.v[team]};if(plea&&(v.heard[team]===plea.a||!v.can.includes(plea.k)))plea=null;if(taking&&(v.ph!=='topic'||v.round!==taking.r))taking=null}
    else{v=null;if(want&&x.deny?.[0]===id&&x.deny[1]===want.a){want=null;note='الرمز غالط. اسقسو المنشط.'}}
  }
  paint();
}
function fromTeam(x){ // كلش يجي من هاتف آخر، نتأكدو منو
  if(!x||typeof x!=='object')return;
  if(!S){if(x.t==='bk'&&typeof x.bk==='string')recover(x.bk);return}
  if(x.ep>S.ep){S=null;net.close();net=null;page='moved';lastKey='';paint();return}
  if(typeof x.id!=='string'||x.id.length>40)return;
  const back=!live(x.id);seenAt[x.id]=Date.now();
  if(x.t==='login'&&(x.team===0||x.team===1)&&!S.phones[x.id]){
    if(x.code===S.codes[x.team])S.phones[x.id]={team:x.team,k:S.n=(S.n||0)+1};else S.deny=[x.id,x.a];
    push();
  }else if(x.t==='topic'&&S.phones[x.id]){
    if(S.ph==='topic'&&S.phones[x.id].team===S.turn&&x.r===S.round){act.topic(S,x.i);push()}else publish();
  }else if(x.t==='joker'&&S.phones[x.id]&&typeof x.a==='string'&&x.a.length<20){
    const t=S.phones[x.id].team;if(S.heard[t]===x.a)publish();else{act.ask(S,t,x.k,x.a);push()}
  }else if(x.t==='login')publish();
  else if(back){publish();paint()}
}
setInterval(()=>S?publish():0,2500);
setInterval(()=>S?paint():hi(),4000);
setInterval(()=>want&&hi(),1500);
const beg=()=>{if(plea&&Date.now()>plea.end){plea=null;paint()}if(plea&&team!==null)net?.send({t:'joker',id:myId(team),k:plea.k,a:plea.a})};
setInterval(beg,1500);
// اختيار المجال يتعاود حتى يوصل للمنشط
const take=()=>{if(!taking||team===null)return;if(v?.ph!=='topic'||Date.now()>taking.end){taking=null;paint()}else net?.send({t:'topic',id:myId(team),i:taking.i,r:v.round})};
setInterval(take,1500);

/* ---------- رجوع المنشط ---------- */
let hostTry=null;
const ask=()=>{if(hostTry&&net){net.send({ask:1})}};
setInterval(()=>{if(!hostTry||S)return;ask();if(Date.now()>hostTry.end){hostTry=null;note='ما لقيناش اللعبة. لازم هاتف فريق يكون حال اللعبة.';paint()}},1500);
async function recover(x){
  const code=hostTry?.code;if(!code)return;const got=await unseal(x,code);if(S||!hostTry)return;
  if(!got){hostTry=null;note='الرمز غالط.';paint();return}
  become(got);
}
function become(s){s={...newRoom(s.codes,s.hostCode),...s};hostTry=null;note='';page='';v=null;team=null;s.ep++;S=s;dirty=true;tab.set('role','host'+room);if(net)publish();push()}
function hostEnter(code){
  const h=store.get('host5');
  if(h?.room===room&&h.S.hostCode===code){become(h.S);open(true);return}
  hostTry={code,end:Date.now()+12000};note='راني نحوس على اللعبة…';paint();open(true);
}

/* ---------- قطع الشاشة ---------- */
const btn=(d,t,c='btn',x='')=>`<button class="${c}" data-do="${d}" ${x}>${t}</button>`;
const tag=(t,n)=>`<i class="tag g${t}">${esc(n[t])}</i>`;
const JK={x2:['الدوبل','النقاط في 2. اطلبوه قبل السؤال.'],swap:['بدل السؤال','قبل أول جواب.'],extra:['لاعب زايد','جواب إضافي في دوركم.'],lock:['القفل','السؤال ما يروحش للخصم.']};
const askCard=()=>S?.ask&&!S.face?`<div class="ask" role="alert"><p>${tag(S.ask.t,S.cfg.names)} طلبو جوكر <b>${JK[S.ask.k][0]}</b></p><div class="two">${btn('grant','وافق')}${btn('refuse','ارفض','btn bad')}</div></div>`:'';
const jokers=x=>{const wait=plea||x.ask?.t===team;return`<div class="box"><b>الجوكرات تاعكم</b><div class="jks">${Object.entries(JK).map(([k,[n,d]])=>{const used=x.jk[team].includes(k);return btn('plea',`<b>${n}</b><small>${used?x.arm[team]&&k==='x2'?'في سؤالكم الجاي':'تلعب':d}</small>`,'jk'+(used?' used':''),`data-k="${k}"${used||wait||!x.can.includes(k)?' disabled':''}`)}).join('')}</div>${wait?'<p role="status">الطلب راه عند المنشط. استناو يوافق.</p>':x.no?.t===team?'<p role="status">المنشط رفض الجوكر.</p>':''}</div>`};
const soloJk=()=>{if(!SOLO)return'';const b=[0,1].flatMap(t=>JOKERS.filter(k=>can(S,t,k)).map(k=>btn('joker',`${esc(S.cfg.names[t])}: ${JK[k][0]}`,'link g'+t,`data-t="${t}" data-k="${k}"`))).join('');return b&&`<div class="box center"><b>طلبو جوكر؟</b><div class="row">${b}</div></div>`};
const remain=()=>S?left(S):clk?Math.max(0,clk.left-(clk.run?Date.now()-clk.at:0)):null;
const running=()=>S?!!S.clock?.end:!!clk?.run, secs=()=>Math.ceil(Math.min(remain(),(S?S.clock:clk).cap*1000)/1000);
const late=()=>remain()===0;
let lastSec=null;
function tick(){ // كل هاتف يحسب وحدو، والمنشط يصحح كل 2.5 ثانية
  const r=remain(),n=r===null?null:secs(),e=$('clock');
  if(e&&n!==null){if(e.textContent!==''+n)e.textContent=n;e.className=n<=10?'low':'';e.classList.toggle('off',!running())}
  if(n!==null&&lastSec!==null&&n<lastSec&&running()){
    if(ac&&loud()){if(n===6)hiss();else if(n<6)SOUNDS[n?'tick':'time'](ac,out,ac.currentTime+.02)}
    if(!n)paint();
  }
  lastSec=n;
}
setInterval(tick,200);
const score=(x,turn)=>`<div class="score">${[0,1].map(t=>`<div${turn===t?' class="turn"':''}><span>${esc(x.names[t])}</span><b>${x.score[t]}</b></div>`).join('')}${remain()===null?'':`<strong id="clock" role="timer" aria-label="الوقت">${secs()}</strong>`}</div>${askCard()}`;
const quest=(x,text)=>`<div class="q"><small>الجولة ${x.round} من ${x.rounds}، ${esc(x.topic)}</small><h2>${esc(text)}</h2>${x.ph==='ready'?'':pot4(x)}</div>`;
const grid=(x,on)=>`<div class="topics">${x.topics.map(([n,i,o])=>btn('topic',esc(n),'topic'+(o?'':' shut')+(taking?.i===i?' mine':''),`data-i="${i}"${on&&o&&!taking?'':' disabled'}`)).join('')}</div>`;
const pot4=x=>`<div class="pot"><b>${x.ph==='result'?x.gain:x.pot}</b><span>${x.ph==='answer'?`نقطة من ${Math.ceil(x.goal)}، بقاو ${x.players-x.guess} أجوبة`:x.ph==='steal'?'نقطة للسرقة':'نقطة'}</span></div>${x.ph==='answer'?`<div class="bar" aria-hidden="true"><i style="width:${Math.min(100,x.pot/x.goal*100)}%"></i></div>`:''}${x.joker?`<p class="jkon">جوكر ${JK[x.joker.k][0]}</p>`:''}`;
const board=(x,full)=>`<ol class="board${full?' tap':''}">${x.board.map((b,i)=>{
  const text=full?full[i]:b.a, inner=`<em>${i+1}</em><span>${text===null?'':esc(text)}</span><b>${b.p}</b>`;
  return`<li class="${b.open?'on':text===null?'':'late'}${was&&b.open&&!was[i]?' new':''}">${full?btn('slot',inner,'',`data-i="${i}"${b.open?' disabled':''}`):`<div>${inner}</div>`}</li>`}).join('')}</ol>`;
const box=(t,p='')=>`<div class="box center"><h2>${t}</h2>${p&&`<p>${p}</p>`}</div>`;
const result=x=>box(x.gain?`${esc(x.names[x.win])} ربحو ${x.gain} نقطة`:'حتى واحد ما ربح نقاط',x.win!==x.turn?'سرقو السؤال!':x.pot>=x.goal?'وصلو للمعدل.':x.joker?.k==='lock'?'لعبو القفل، والسؤال ما راحش للخصم.':'السرقة ما نجحتش، والنقاط تبقى عندهم.');
// الرسالة تبان في هاتف الخاسر برك. بهاتف واحد، تبان ومعاها اسم الفريق الخاسر.
const jab=(x,w)=>{const j=(x.ph==='end'?LAST:JABS)[x.jab];return!j||!SOLO&&(S||team===w)?'':`<div class="jab">${SOLO?`<small>رسالة ل${esc(called(x.names[1-w]))}</small>`:''}<p>${esc(j).replace('{w}',()=>`<bdi>${esc(called(x.names[w]))}</bdi>`)}</p></div>`};
const end=x=>{const[a,b]=x.score,w=a===b?-1:a>b?0:1;return`<div class="center stack">${MIC}<h1>${w<0?'تعادل!':`ربح ${esc(x.names[w])}!`}</h1><p class="big"><bdi>${esc(x.names[0])}</bdi> ${a}، <bdi>${esc(x.names[1])}</bdi> ${b}</p>${w<0?'':jab(x,w)}<div class="box"><b>${w<0?'ما كانش خاسر، يعني كامل تتعاقبو':'العقوبة'}</b><p>${DARES[(a+b)%DARES.length]}</p></div></div>`};
const alert=()=>note?`<p class="note" role="alert">${note}</p>`:'';

const hello=(name,p,x='')=>`<div class="center stack hello">${MIC}<h1>مرحبا بكم يا كهول الجزائر!</h1><h2>${name}</h2><p>${p}</p></div>${x}`;

/* ---------- شاشات المنشط ---------- */
const phones=()=>[0,1].map(t=>{const p=Object.entries(S.phones).filter(([,p])=>p.team===t);return`<div class="box g${t}"><div class="send"><b>${esc(S.cfg.names[t])}</b><span>الرمز <strong class="pin">${S.codes[t]}</strong></span></div>${p.map(([id,x])=>`<div class="send"><span>هاتف ${x.k}، ${live(id)?'متصل':'ماشي متصل'}</span>${btn('kick','خرجو','link',`data-id="${esc(id)}"`)}</div>`).join('')||'<p>مازال حتى هاتف ما دخل</p>'}</div>`}).join('');
const panel=()=>`<details class="box" id="panel"><summary><b>الهواتف والرموز</b></summary>${phones()}<p>كي تخرج هاتف، رمز الفريق يتبدل.</p><p>رمز المنشط: <strong class="pin">${S.hostCode}</strong></p>${btn('share','ابعث الرابط','link')}</details>`;
const mute=()=>btn('sound',loud()?'طفي الصوت':'شعل الصوت','link');
const over=()=>late()?`<p class="note" role="alert">الوقت كمل! إذا جاوبو قبل الجرس، مازال تقدر تضغط على جوابهم.</p>`:'';
const bad=t=>late()?btn('time',t?'ما سرقوش':'وقف الدور','btn bad'):btn('wrong',t?'غلطو في السرقة':'ماشي في القائمة','btn bad');
const tools=()=>`<div class="row">${S.clock&&!late()?btn('pause',running()?'حبس الوقت':'شغل الوقت','link'):''}${S.hist.length?btn('undo','رجع خطوة','link'):''}${SOLO&&['answer','steal','result'].includes(S.ph)?btn('face','وري اللوحة للفرق','link'):''}${mute()}</div>${SOLO?'':panel()}`;
const faceTeam=()=>S.ph==='steal'?1-S.turn:S.turn;
const field=(id,label,val,x='')=>`<label for="${id}">${label}<input class="field" id="${id}" value="${esc(val)}" ${x}></label>`;
const num=(id,label,val,lo,hi)=>field(id,label,val,`type="number" inputmode="numeric" min="${lo}" max="${hi}" required`);
const pcts=p=>p.map((p,i)=>num('c'+i,`الجواب ${i+1}`,p,1,100)).join('');
const H={
setup:()=>{const c=S.cfg;return`<h1 class="mid">إعدادات اللعبة</h1><form id="setup">
<div class="two">${[0,1].map(t=>`<div class="box g${t}">${field('n'+t,`اسم الفريق ${'AB'[t]}`,c.names[t],'maxlength="18" autocomplete="off" required')}</div>`).join('')}</div>
${btn('names','اسمع كيفاش يتقراو الأسماء','link','type="button"')}<p id="hear" role="status"></p>
<div class="box">${num('players','عدد اللاعبين في كل فريق',c.players,2,7)}<p id="slots" role="status"></p><div class="two">${num('rounds','الجولات',c.rounds,1,10)}${num('thr','المعدل %',c.thr,1,100)}</div><div class="two">${num('t1','وقت السؤال بالثواني',c.t1??40,0,300)}${num('t2','وقت السرقة بالثواني',c.t2??20,0,300)}</div><p>اكتب 0 إذا ما تحبش الوقت.</p>${num('total','مجموع نقاط السؤال',c.total,10,1000)}<p>إذا وصل الفريق للمعدل، يربح السؤال.</p></div>
<details class="box" id="dpct"><summary><b>تقسيم النقاط على الأجوبة</b></summary><p>بالنسبة المئوية، من الجواب الأشهر للأقل شهرة.</p><div class="four" id="pcts">${pcts(c.pct)}</div><p id="sum" role="status"></p>${btn('pct','رجع التقسيم الأصلي','link','type="button"')}</details>
<details class="box" id="dmine"><summary><b>أسئلتي (${S.mine.length})</b></summary><p>كل سؤال يدخل في المجال اللي تختارو.</p>${S.mine.map((q,i)=>`<div class="send"><span>${esc(q[0])}، ${esc(TOPICS[q[2]]||TOPICS.at(-1))}</span>${btn('del','نحي','link',`type="button" data-i="${i}"`)}</div>`).join('')}
<label for="mt">المجال<select class="field" id="mt">${TOPICS.map((n,i)=>`<option value="${i}"${i===TOPICS.length-1?' selected':''}>${esc(n)}</option>`).join('')}</select></label><label for="mq">السؤال<input class="field" id="mq" maxlength="90" autocomplete="off"></label><label for="ma">الأجوبة، كل جواب في سطر، من الأشهر للأقل<textarea class="field" id="ma" rows="6" maxlength="500"></textarea></label>${btn('add','زيد السؤال','link','type="button"')}<p id="madd" role="alert"></p></details>
<button class="btn">كمل</button></form>`},
lobby:()=>SOLO?hello(`${tag(0,S.cfg.names)} ضد ${tag(1,S.cfg.names)}`,`${S.cfg.rounds} جولات، وفي كل جولة سؤال لكل فريق.`,btn('begin','ابدا اللعبة')+`<div class="row">${btn('back','الإعدادات','link')}</div>`):`<div class="center stack"><h1 class="mid">دخلو الفرق</h1><p>ابعث نفس الرابط للفريقين، ومد كل فريق رمزو برك.</p><div class="qr">${qr()}</div>${btn('share','ابعث الرابط')}</div>${phones()}
<div class="box"><p>رمز المنشط: <strong class="pin">${S.hostCode}</strong></p><p>خليه عندك برك. إذا بدلت الهاتف، ترجع بيه للوحة.</p></div>${btn('begin','ابدا اللعبة')}<div class="row">${btn('back','الإعدادات','link')}</div>`,
topic:x=>`${score(x,x.turn)}<div class="q"><small>الجولة ${x.round} من ${x.rounds}</small><h2>${esc(x.names[x.turn])} يختارو المجال</h2></div><p>${SOLO?'وريلهم المجالات، واضغط على اللي يختاروه.':'راهم يختارو في هاتفهم. تقدر تضغط في بلاصتهم.'}</p>${grid(x,1)}${soloJk()}${tools()}`,
ready:x=>`${score(x,x.turn)}${quest(x,cur(S)[0])}<p>${SOLO?'أنت برك تشوف السؤال. واجد؟':'السؤال يبان عندك برك، حتى تبعثو.'}</p>${btn('send',`ابعث السؤال ل${esc(called(x.names[x.turn]))}${S.arm[x.turn]?'، دوبل':''}`,'btn g'+x.turn)}
${soloJk()}<div class="row">${btn('swap','سؤال آخر','link')}</div><details class="box" id="dl"><summary><b>أسئلة أخرى في هذا المجال</b></summary><div class="list">${free(S,S.topic).map(i=>i===S.q?'':btn('choose',esc(bank(S)[i][0]),'link',`data-i="${i}"`)).join('')||'<p>ما كانش أسئلة أخرى</p>'}</div></details>${tools()}`,
answer:x=>`${score(x,x.turn)}${quest(x,cur(S)[0])}${over()}<p>دور ${tag(x.turn,x.names)} كي يكون الجواب صحيح ولا قريب، اضغط عليه.</p>${board(x,cur(S)[1])}${bad(0)}${soloJk()}${tools()}`,
steal:x=>`${score(x,1-x.turn)}${quest(x,cur(S)[0])}${over()}${box('فرصة السرقة!',`${tag(1-x.turn,x.names)} عندهم جواب واحد. إذا صحيح، يدو ${x.pot} نقطة ونقاط جوابهم.`)}${board(x,cur(S)[1])}${bad(1)}${soloJk()}${tools()}`,
result:x=>`${score(x)}${quest(x,cur(S)[0])}${result(x)}${jab(x,x.win)}${btn('next',S.had[1-S.turn]&&S.round>=S.cfg.rounds?'شكون ربح؟':'السؤال الجاي')}${board(x,null)}${S.show?'':`<div class="row">${btn('show','اكشف كامل الأجوبة للفرق','link')}</div>`}${tools()}`,
end:x=>`${end(x)}${btn('back','ماتش جديد')}${tools()}`,
};
/* ---------- شاشات الفرق ---------- */
const wait=x=>`${score(x)}<div class="center stack">${MIC}<h1 class="mid">${esc(x.names[team])}</h1>`;
const T={
setup:x=>hello(esc(called(x.names[team])),'راكم داخل. المنشط راه يحضر اللعبة.'),
lobby:x=>hello(esc(called(x.names[team])),'راكم داخل. استناو المنشط يبدا.'),
topic:x=>x.turn===team?`${score(x,x.turn)}<div class="center"><h1 class="mid">اختارو المجال</h1><p>${taking?'الاختيار راه يروح للمنشط…':'واش من مجال تحبو نسقسيوكم فيه؟'}</p></div>${grid(x,1)}${jokers(x)}`:`${score(x,x.turn)}${box(`${esc(x.names[x.turn])} راهم يختارو المجال`,'المجال اللي يختاروه يتغلق.')}${grid(x,0)}${jokers(x)}`,
ready:x=>`${score(x,x.turn)}<div class="center stack">${MIC}<p>${tag(x.turn,x.names)} اختارو</p><h1 class="mid">${esc(x.topic)}</h1><p>السؤال جاي. حضرو رواحكم!</p></div>${jokers(x)}`,
answer:x=>x.turn===team?`${score(x,x.turn)}${quest(x,x.q)}${board(x)}<p class="hint">${late()?'الوقت كمل!':'دوركم! كل لاعب يقول جواب واحد للمنشط.'}</p>${S?'':jokers(x)}`
 :`${score(x,x.turn)}${box(`دور ${esc(x.names[x.turn])}`,`المجال: ${esc(x.topic)}. `+(x.joker?.k==='lock'?'لعبو القفل. هذا السؤال ما يتسرقش.':'حضرو رواحكم. إذا ما وصلوش للمعدل، تقدرو تسرقو النقاط.'))}<div class="q">${pot4(x)}</div>`,
steal:x=>`${score(x,1-x.turn)}${quest(x,x.q)}${x.turn===team?box('ما وصلتوش للمعدل',`${esc(x.names[1-team])} راهم يحاولو يسرقو ${x.pot} نقطة.`):box('تقدرو تسرقو!',`جواب واحد برك. إذا صحيح، تدو ${x.pot} نقطة ونقاط جوابكم.`)}${late()?'<p class="hint">الوقت كمل!</p>':''}${board(x)}${!S&&x.turn===team?jokers(x):''}`,
result:x=>`${score(x)}${quest(x,x.q)}${result(x)}${jab(x,x.win)}${board(x)}`,
end,
};
const P={
start:()=>`<div class="center stack">${MIC}<h1>أشهر الأجوبة</h1><p>خمنو واش يجاوبو أغلب الناس. الجواب الأشهر فيه نقاط كثر.</p></div>
${btn('new',SOLO?'ابدا لعبة، أنا المنشط':'أنشئ لعبة، أنا المنشط')}${store.get('host5')?btn('resume','كمل اللعبة اللي حبست','link'):''}
<ol class="steps"><li>${SOLO?'المنشط يشد الهاتف، يقرا السؤال بالصوت، ويوري اللوحة للفرق.':'المنشط يبعث الرابط، وكل فريق يدخل برمزو.'}</li><li>كل فريق يختار المجال اللي يحبو نسقسيوه فيه.</li><li>كل لاعب يعطي جواب واحد. إذا وصل الفريق للمعدل، النقاط تاعو.</li><li>ما وصلوش؟ الفريق الآخر عندو فرصة وحدة باش يسرق السؤال.</li><li>كل فريق عندو 4 جوكرات: الدوبل، بدل السؤال، لاعب زايد، والقفل. كل واحد يتلعب مرة وحدة، بموافقة المنشط.</li></ol><p class="small">ترتيب الأجوبة ونقاطها تقدير تاعنا، ماشي سبر آراء حقيقي. البيانو: Salamander Grand Piano، Alexander Holm، <a href="https://creativecommons.org/licenses/by/3.0/" style="color:inherit">CC BY 3.0</a>.</p>`,
who:()=>{const n=m?.names||CFG.names;return`<div class="center stack">${MIC}<h1>أشهر الأجوبة</h1><p>شكون نتوما؟</p></div>${[0,1].map(t=>btn('team',esc(n[t]),'btn g'+t,`data-t="${t}"`)).join('')}${btn('hostgate','أنا المنشط','link')}${alert()}`},
code:()=>`<div class="center stack">${MIC}<h1 class="mid">${team===null?'المنشط':esc((m?.names||CFG.names)[team])}</h1></div><form id="code"><label for="pin">${team===null?'اكتب رمز المنشط':'اكتبو الرمز اللي عطاهولكم المنشط'}<input class="field pinput" id="pin" inputmode="numeric" maxlength="6" autocomplete="off" required></label><button class="btn"${want||hostTry?' disabled':''}>${want||hostTry?'استنى…':'ادخل'}</button></form>${alert()}${btn('leave','رجوع','link')}`,
moved:()=>`${box('اللوحة انفتحت في بلاصة أخرى','هذي الشاشة حبست باش ما يكونش زوج منشطين.')}${btn('reload','رجوع للبداية')}`,
};
let qrFor='',qrSvg='';
function qr(){if(qrFor!==room&&globalThis.qrcode){const q=qrcode(0,'M');q.addData(link());q.make();qrSvg=q.createSvgTag({cellSize:4,margin:8,scalable:true});qrFor=room}return qrSvg}

/* ---------- الرسم ---------- */
function paint(){
  const x=S?view(S,S.turn):v, name=x?x.ph:page||(SOLO||!room?'start':team!==null?'code':'who');
  // ما نعاودوش الرسم إذا ما تبدل والو، باش الكتابة ما تتمحاش
  const face=SOLO&&S?.face&&x.board, side=face?faceTeam():team;
  const k=JSON.stringify([!!S,face,loud(),name,team,x,note,m?.names,!!want,!!plea,taking?.i,remain()===null,late(),running(),!!hostTry,S&&name!=='setup'?[S.q,S.topic,S.phones,S.codes,Object.keys(S.phones).map(live)]:0,S?.mine]);
  if(k===lastKey)return;lastKey=k;
  const at=name+!!face+(x?x.round:''),same=at===lastAt,f=document.activeElement?.id;
  const keep=[...app.querySelectorAll('input,textarea,select')].map(e=>[e.id,e.value]),opened=[...app.querySelectorAll('details[open]')].map(e=>e.id);
  was=prev?.board&&x?.board&&prev.q===x.q?prev.board.map(b=>b.open):null;
  document.body.className=face||!S&&team!==null?'t'+side:'';
  if(face){team=side;app.innerHTML=T[name](x)+btn('face','رجعو الهاتف للمنشط');team=null}
  else app.innerHTML=x?(S?H:T)[name](x)+(S?'':`<div class="row">${mute()}</div>`):P[name]();
  const refill=()=>{for(const[id,val]of keep){const e=$(id);if(e)e.value=val}};
  if(same){refill();if(name==='setup'&&S){resize();refill()}for(const id of opened)if($(id))$(id).open=true;if(f)$(f)?.focus()}else scrollTo(0,0);
  if(name==='setup'&&S)sum();
  if(x&&prev){let wait=0;
    if(loud()&&prev.ph==='ready'&&x.ph==='answer'){sfx('intro');say(`الجولة ${NTH[x.round-1]}. السؤال ل${called(x.names[x.turn])}. المجال: ${x.topic}${x.joker?'. النقاط دوبل':''}${x.q?`. ${x.q}؟`:''}`,LEAD+2.1)}
    else if(loud()&&x.ph==='answer'&&prev.q&&x.q!==prev.q&&x.jk.flat().length>prev.jk.flat().length)say(`السؤال الجديد. ${x.q}؟`,LEAD+1.5)
    else if(loud()&&(x.ph!==prev.ph||x.guess!==prev.guess))hush();
    if(x.jk.flat().length>prev.jk.flat().length)sfx('joker');
    if(S&&x.ask&&!prev.ask)sfx('ask');
    if(['answer','steal'].includes(prev.ph)&&['answer','steal','result'].includes(x.ph)&&x.turn===prev.turn){
      if(x.pot>prev.pot){sfx('right');wait=1.1}
      else if(x.guess>prev.guess||prev.ph==='steal'&&x.ph==='result'&&x.joker?.k!=='lock'){sfx('wrong');wait=2;if(!S)try{navigator.vibrate?.(300)}catch{}}
      if(x.ph==='result'&&x.gain)sfx('win',wait);
    }
    if(x.ph==='end'&&prev.ph!=='end')sfx('win');
    scare(wait);
  }else scare();
  prev=x;lastAt=at;
}
function push(){if(S.ask&&!can(S,S.ask.t,S.ask.k))drop(S);store.set('host5',{room,S});dirty=true;publish();paint()}
const run=(name,...a)=>{act[name](S,...a);push()};
const readCfg=()=>({names:[$('n0').value,$('n1').value],players:$('players').value,rounds:$('rounds').value,total:$('total').value,thr:$('thr').value,t1:$('t1').value,t2:$('t2').value,pct:[...$('pcts').querySelectorAll('input')].map(e=>Number(e.value))});
const players=()=>cleanCfg(readCfg()).players;
function resize(){const n=players();if($('pcts').querySelectorAll('input').length!==n+1)$('pcts').innerHTML=pcts(defPct(n));sum()}
function sum(){const p=readCfg().pct,t=p.reduce((a,b)=>a+b,0),e=$('sum');$('slots').textContent=`كل لاعب عندو جواب واحد، واللوحة فيها ${players()+1} أجوبة.`;e.textContent=pctOk(p)?'المجموع 100%':`المجموع ${t}%. لازم يكون 100%، وكل جواب أكثر من 0.`;return pctOk(p)}

const saw=()=>{const q=cur(S)[0];store.set('seen',[...(store.get('seen')||[]).filter(x=>x!==q),q])};
const DO={
  new(){if(!SOLO)room=Net.newRoom();S=newRoom([rnd(4),rnd(4)],rnd(6));while(S.codes[0]===S.codes[1])S.codes[1]=rnd(4);S.cfg=cleanCfg(store.get('cfg')||CFG);S.mine=store.get('mine')||[];tab.set('role','host'+room);if(!SOLO)history.replaceState(null,'','#r='+room);push();open(true)},
  resume(){const h=store.get('host5');room=h.room;if(!SOLO)history.replaceState(null,'','#r='+room);become(h.S);open(true)},
  async share(d,b){const u=link();try{if(navigator.share)await navigator.share({text:'أشهر الأجوبة: ادخلو من هنا، والرمز عند المنشط',url:u});else{await navigator.clipboard.writeText(u);b.textContent='تنسخ الرابط'}}catch(x){if(x.name!=='AbortError'){b.insertAdjacentHTML('afterend',`<p class="note" dir="ltr">${esc(u)}</p>`)}}},
  kick(d){const p=S.phones[d.id];if(!p)return;delete S.phones[d.id];let c;do c=rnd(4);while(S.codes.includes(c));S.codes[p.team]=c;push()},
  sound(){store.set(S?'sound-host':'sound-team',!loud());scare();if(!loud())hush();paint()},
  names(d,b){$('hear').textContent=!synth?'هذا المتصفح ما يقراش الأسماء. حل اللعبة في Chrome.':synth.getVoices().length&&!arabic()?'ما كانش صوت عربي في هذا الهاتف. زيدو من إعدادات النطق (Text-to-speech).':'';if(ac)hiss();say(readCfg().names.map(called).join('. '),LEAD)},
  face(){S.face=!S.face;push()},
  begin(){act.begin(S,store.get('seen')||[]);push()},
  topic(d){if(S)run('topic',+d.i);else{taking={i:+d.i,r:v.round,end:Date.now()+15000};take();paint()}},
  send(){S.face=false;saw();run('send')},
  joker(d){act.joker(S,+d.t,d.k);if(d.k==='swap')saw();push()},
  grant(){if(S.ask)DO.joker(S.ask)},
  plea(d){plea={k:d.k,a:rnd(8),end:Date.now()+20000};beg();paint()},
  slot(d){run('slot',+d.i)}, choose(d){run('choose',+d.i)},
  pct(){$('pcts').innerHTML=pcts(defPct(players()));sum()},
  add(){const q=$('mq').value.trim(),a=[...new Set($('ma').value.split('\n').map(x=>x.trim().slice(0,40)).filter(Boolean))].slice(0,8);
    if(!q||a.length<3){$('madd').textContent='لازم سؤال و3 أجوبة على الأقل.';return}
    S.mine=[...S.mine,[q,a,+$('mt').value]];store.set('mine',S.mine);$('mq').value=$('ma').value='';push()},
  del(d){S.mine=S.mine.filter((_,i)=>i!==+d.i);store.set('mine',S.mine);push()},
  team(d){team=+d.t;note='';page='';tab.set('role',team+room);const me=m?.in[myId(team)];if(me)v=m.v[team];paint();hi()},
  hostgate(){page='code';note='';paint()},
  leave(){team=null;page='';note='';want=null;hostTry=null;tab.set('role','');open(false);paint()},
  reload(){tab.set('role','');location.reload()},
};
app.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b)return;const d=b.dataset;DO[d.do]?DO[d.do](d,b):run(d.do)});
app.addEventListener('input',e=>{if(e.target.id==='players'&&e.target.value)resize();if(/^c\d$/.test(e.target.id))sum()});
app.addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id==='setup'){if(!sum()){$('dpct').open=true;$('c0').focus();return}const c=cleanCfg(readCfg());store.set('cfg',c);run('setup',c,S.mine)}
  else{const code=digits($('pin').value);if(!code)return;if(team===null)hostEnter(code);else{note='';want={code,a:rnd(8)};hi();paint()}}});

/* ---------- البداية ---------- */
const role=tab.get('role')||'', h0=store.get('host5');
if(room&&role==='host'+room&&h0?.room===room){become(h0.S);open(true)}
else{if(room&&!SOLO){if(role==='0'+room||role==='1'+room)team=+role[0];open(false)}paint()}
}
