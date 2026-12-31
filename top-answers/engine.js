// قواعد اللعبة، بلا شاشة وبلا شبكة. هاتف المنشط وحدو يشغلها.
// كل لاعب جواب واحد. وصلو للمعدل: النقاط تاعهم. ما وصلوش: الفريق الآخر عندو فرصة وحدة يسرق.
// نقسمو total على n أجوبة، والأوزان من الأشهر للأقل
function share(w,total){
  const sum=w.reduce((a,b)=>a+b),raw=w.map(x=>x/sum*total),out=raw.map(Math.floor),rest=total-out.reduce((a,b)=>a+b);
  raw.map((x,i)=>[x-out[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,rest).forEach(([,i])=>out[i]++);
  return out;
}
// الأجوبة في اللوحة = عدد اللاعبين + 1. الأسئلة فيها 8 أجوبة، يعني 7 لاعبين على الأكثر.
const defPct=players=>share([25,20,15,12,10,8,6,4].slice(0,players+1),100);
const CFG={names:['فريق A','فريق B'],players:4,rounds:5,total:100,thr:70,t1:40,t2:20,pct:defPct(4)};
const int=(x,lo,hi,d)=>{x=Math.round(Number(x));return Number.isFinite(x)?Math.min(hi,Math.max(lo,x)):d};
const pctOk=p=>Array.isArray(p)&&p.every(x=>x>0)&&p.reduce((a,b)=>a+b,0)===100;
function cleanCfg(c){
  const players=int(c.players,2,7,4),out={names:[0,1].map(t=>String(c.names[t]).trim().slice(0,18)||CFG.names[t]),players,
    rounds:int(c.rounds,1,10,5),total:int(c.total,10,1000,100),thr:int(c.thr,1,100,70),t1:int(c.t1,0,300,40),t2:int(c.t2,0,300,20),pct:pctOk(c.pct)&&c.pct.length===players+1?c.pct:defPct(players)};
  if(out.names[0]===out.names[1])out.names[1]+=' 2';
  return out;
}
// سؤال فيه أجوبة أقل من اللوحة: نفس النسب، مكبرة باش المجموع يبقى كامل
const points=(cfg,n)=>share(cfg.pct.slice(0,n),cfg.total);
const bank=S=>[...QUESTIONS,...S.mine];
// أسئلة المنشط بلا مجال تروح للمجال الأخير
const topicOf=(S,i)=>bank(S)[i][2]??TOPICS.length-1;
const free=(S,t)=>bank(S).map((_,i)=>i).filter(i=>topicOf(S,i)===t&&!S.used.includes(i));
// مجال تلعب يتغلق. إذا تغلقو كامل، يعاودو يتفتحو.
function topics(S){const l=TOPICS.map((_,t)=>t).filter(t=>free(S,t).length),o=l.filter(t=>!S.done.includes(t));return o.length?o:l}
const cur=S=>{const[q,a]=bank(S)[S.q];return[q,a.slice(0,S.cfg.players+1)]}, mul=S=>S.joker?.k==='x2'?2:1, pts=S=>points(S.cfg,cur(S)[1].length).map(p=>p*mul(S));
const goal=S=>S.cfg.total*mul(S)*S.cfg.thr/100;
const need=S=>S.cfg.players+(S.joker?.k==='extra'?1:0);
// 4 جوكرات لكل فريق، كل واحد مرة في الماتش، وواحد برك في السؤال. jk: اللي تلعبو، arm: دوبل يستنى السؤال الجاي، joker: تاع هذا السؤال
const JOKERS=['x2','swap','extra','lock'];
function can(S,t,k){
  if(!JOKERS.includes(k)||S.jk[t].includes(k))return false;
  if(k==='x2')return['topic','ready'].includes(S.ph)&&!S.had[t];
  if(t!==S.turn||S.joker)return false;
  return k==='swap'?S.ph==='answer'&&!S.guess&&free(S,S.topic).length>0:S.ph==='answer'||S.ph==='steal';
}
const pot=S=>pts(S).reduce((a,p,i)=>a+(S.open[i]?p:0),0);
const FIELDS=['ph','round','had','q','used','turn','open','guess','score','win','gain','show','jab','jabs','jk','arm','joker','topic','done'];
const newRoom=(codes,hostCode,ep=1)=>({ph:'setup',ep,codes,hostCode,phones:{},deny:null,cfg:CFG,mine:[],round:1,had:[false,false],q:0,used:[],turn:0,open:[],guess:0,score:[0,0],win:0,gain:0,show:false,jab:null,jabs:[],jk:[[],[]],arm:[false,false],joker:null,topic:0,done:[],ask:null,no:null,clock:null,heard:['',''],hist:[]});
// الوقت: {end} يمشي، {left} محبوس، cap الثواني اللي تبان. كي يكمل، المنشط هو اللي يوقف الدور (time)، باش الجواب الأخير ما يضيعش.
const left=S=>S.clock?Math.max(0,S.clock.end?S.clock.end-Date.now():S.clock.left):null;
const start=(S,sec,delay)=>{S.clock=sec?{end:Date.now()+(sec+delay)*1000,cap:sec}:null};
const halt=S=>{if(S.clock?.end)S.clock={left:left(S),cap:S.clock.cap}};
const go=S=>{if(S.clock&&!S.clock.end)S.clock={end:Date.now()+S.clock.left,cap:S.clock.cap}};
const drop=S=>{if(S.ask?.run)go(S);S.ask=null};
const snap=S=>{S.hist=[...S.hist,JSON.stringify({...Object.fromEntries(FIELDS.map(f=>[f,S[f]])),clock:S.clock&&{left:left(S),cap:S.clock.cap,run:!!(S.clock.end||S.ask?.run)}})].slice(-12)};
// رسالة للخاسر، وما تتعاودش حتى يكملو كامل. تبقى محسوبة من ماتش لماتش.
function tease(S){
  const used=S.jabs||[],free=JABS.map((_,i)=>i).filter(i=>!used.includes(i)),from=free.length?free:JABS.map((_,i)=>i);
  S.jab=from[Math.floor(Math.random()*from.length)];S.jabs=free.length?[...used,S.jab]:[S.jab];
}
function settle(S,win,gain){S.ph='result';S.clock=null;S.jab=null;if(gain)tease(S);S.win=win;S.gain=gain;S.score[win]+=gain;S.show=false}
function count(S){ // كي يكملو كامل اللاعبين
  if(S.guess<need(S)&&!S.open.every(Boolean))return;
  if(pot(S)>=goal(S)||S.joker?.k==='lock'||S.open.every(Boolean))settle(S,S.turn,pot(S));else{S.ph='steal';start(S,S.cfg.t2,3)}
}
// ثواني قراءة السؤال بالصوت، تقريبا. الوقت ما يبداش قبل ما تكمل.
const aloud=S=>1+Math.ceil(cur(S)[0].length/12);
const act={
  setup(S,cfg,mine){if(S.ph!=='setup'||!pctOk(cfg.pct))return;S.cfg=cleanCfg(cfg);S.mine=mine;S.ph='lobby'},
  back(S){if(S.ph==='lobby'||S.ph==='end')S.ph='setup'},
  begin(S,seen=[],rnd=Math.random){if(S.ph!=='lobby')return;
    S.round=1;S.had=[false,false];S.score=[0,0];S.used=[];S.hist=[];S.jk=[[],[]];S.arm=[false,false];S.joker=S.ask=S.no=S.clock=null;S.old=seen;S.done=[];S.turn=0;S.ph='topic'}, // الفريق الأول يبدا كل جولة، ويختار المجال
  topic(S,i,rnd=Math.random){if(S.ph!=='topic'||!topics(S).includes(i))return;snap(S);if(S.done.includes(i))S.done=[];S.done=[...S.done,i];S.topic=i;S.q=draw(S,rnd);S.ph='ready'},
  choose(S,q){if(S.ph==='ready'&&free(S,S.topic).includes(q))S.q=q},
  swap(S,rnd=Math.random){if(S.ph==='ready')S.q=draw(S,rnd,S.q)},
  send(S){if(S.ph!=='ready')return;snap(S);const t=S.turn;S.used.push(S.q);S.joker=S.arm[t]?{t,k:'x2'}:null;S.arm[t]=false;S.no=null;S.open=cur(S)[1].map(()=>false);S.guess=0;S.ph='answer';start(S,S.cfg.t1,8+aloud(S))}, // 8 ثواني: الموسيقى وقراءة اسم الفريق والمجال
  slot(S,i){
    if(!(i in S.open)||S.open[i])return;
    if(S.ph==='answer'){snap(S);S.open[i]=true;S.guess++;count(S)}
    else if(S.ph==='steal'){snap(S);S.open[i]=true;settle(S,1-S.turn,pot(S))}
  },
  wrong(S){
    if(S.ph==='answer'){snap(S);S.guess++;count(S)}
    else if(S.ph==='steal'){snap(S);settle(S,S.turn,pot(S))}
  },
  show(S){if(S.ph==='result')S.show=true},
  next(S){if(S.ph!=='result')return;snap(S);S.had[S.turn]=true;S.joker=S.no=null;
    if(S.had[0]&&S.had[1]){if(S.round>=S.cfg.rounds){S.ph='end';S.jab=S.score[0]===S.score[1]?null:Math.floor(Math.random()*LAST.length);return}S.round++;S.had=[false,false]}
    S.turn=S.had[0]?1:0;S.ph='topic'},
  // الفريق يطلب، والمنشط يوافق (joker) ولا يرفض (refuse). a رقم الطلب، باش اللي يتعاود في الشبكة ما يتحسبش زوج مرات
  ask(S,t,k,a){if(S.ask||S.heard[t]===a)return;S.heard[t]=a;S.no=null;if(can(S,t,k)){S.ask={t,k,run:!!S.clock?.end};halt(S)}}, // الوقت يحبس حتى يجاوب المنشط
  refuse(S){S.no=S.ask;drop(S)},
  pause(S){S.clock?.end?halt(S):go(S)},
  time(S){if(left(S)!==0)return;if(S.ph==='steal'){act.wrong(S);return}snap(S);S.guess=need(S);count(S)},
  joker(S,t,k,rnd=Math.random){if(!can(S,t,k))return;drop(S);snap(S);S.jk=S.jk.map((u,i)=>i===t?[...u,k]:u);S.no=null;
    if(k==='x2'){S.arm[t]=true;return}
    S.joker={t,k};
    if(k==='swap'){S.q=draw(S,rnd);S.used.push(S.q);S.open=cur(S)[1].map(()=>false);start(S,S.cfg.t1,4+aloud(S))}
    else if(k==='extra'){if(S.ph==='steal')start(S,S.cfg.t2,2);S.ph='answer'}
    else if(S.ph==='steal')settle(S,t,pot(S))}, // القفل: السؤال ما يروحش للخصم
  undo(S){const h=S.hist.pop();if(!h)return;Object.assign(S,JSON.parse(h));if(S.clock?.run)go(S)},
};
// أسئلة المنشط هي الأولى، ومن بعد اللي ما تلعبوش من قبل، ومن بعد الأقدم
function draw(S,rnd,not=-1){
  const l=free(S,S.topic).filter(i=>i!==not),old=S.old||[];
  const first=l.filter(i=>i>=QUESTIONS.length),fresh=l.filter(i=>!old.includes(bank(S)[i][0]));
  const at=i=>old.indexOf(bank(S)[i][0]),from=first.length?first:fresh.length?fresh:l.sort((a,b)=>at(a)-at(b)).slice(0,1);
  return from.length?from[Math.floor(rnd()*from.length)]:S.q;
}
// واش يشوف كل فريق. الأجوبة المغلوقة ما تخرجش من هاتف المنشط، وفريق ما يشوفش سؤال الآخر قبل السرقة.
function view(S,t){
  const v={ph:S.ph,round:S.round,rounds:S.cfg.rounds,names:S.cfg.names,score:S.score,jk:S.jk,arm:S.arm,ask:S.ask,no:S.no,heard:S.heard,can:JOKERS.filter(k=>can(S,t,k))};
  if(S.ph==='result'||S.ph==='end')v.jab=S.jab;
  if(S.ph==='topic'||S.ph==='ready')v.turn=S.turn;
  if(S.ph==='topic'){const o=topics(S);v.topics=TOPICS.map((n,i)=>[n,i,o.includes(i)]).filter(x=>x[2]||S.done.includes(x[1]))}
  if(['ready','answer','steal','result'].includes(S.ph))v.topic=TOPICS[S.topic];
  if(['answer','steal','result'].includes(S.ph)){
    Object.assign(v,{turn:S.turn,guess:S.guess,players:need(S),joker:S.joker,pot:pot(S),goal:goal(S),win:S.win,gain:S.gain});
    if(S.ph!=='answer'||t===S.turn){v.q=cur(S)[0];const p=pts(S);
      v.board=cur(S)[1].map((a,i)=>({p:p[i],open:S.open[i],a:S.open[i]||S.ph==='result'&&S.show?a:null}))}
  }
  return v;
}
if(typeof module!=='undefined')module.exports={aloud,can,topics,topicOf,free,left,CFG,defPct,cur,act,newRoom,view,points,pot,cleanCfg,pctOk,bank};
