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
const CFG={names:['فريق A','فريق B'],players:4,rounds:5,total:100,thr:70,pct:defPct(4)};
const int=(x,lo,hi,d)=>{x=Math.round(Number(x));return Number.isFinite(x)?Math.min(hi,Math.max(lo,x)):d};
const pctOk=p=>Array.isArray(p)&&p.every(x=>x>0)&&p.reduce((a,b)=>a+b,0)===100;
function cleanCfg(c){
  const players=int(c.players,2,7,4),out={names:[0,1].map(t=>String(c.names[t]).trim().slice(0,18)||CFG.names[t]),players,
    rounds:int(c.rounds,1,10,5),total:int(c.total,10,1000,100),thr:int(c.thr,1,100,70),pct:pctOk(c.pct)&&c.pct.length===players+1?c.pct:defPct(players)};
  if(out.names[0]===out.names[1])out.names[1]+=' 2';
  return out;
}
// سؤال فيه أجوبة أقل من اللوحة: نفس النسب، مكبرة باش المجموع يبقى كامل
const points=(cfg,n)=>share(cfg.pct.slice(0,n),cfg.total);
const bank=S=>[...QUESTIONS,...S.mine];
const cur=S=>{const[q,a]=bank(S)[S.q];return[q,a.slice(0,S.cfg.players+1)]}, pts=S=>points(S.cfg,cur(S)[1].length);
const goal=S=>S.cfg.total*S.cfg.thr/100;
const pot=S=>pts(S).reduce((a,p,i)=>a+(S.open[i]?p:0),0);
const FIELDS=['ph','round','had','q','used','turn','open','guess','score','win','gain','show','jab','jabs'];
const newRoom=(codes,hostCode,ep=1)=>({ph:'setup',ep,codes,hostCode,phones:{},deny:null,cfg:CFG,mine:[],round:1,had:[false,false],q:0,used:[],turn:0,open:[],guess:0,score:[0,0],win:0,gain:0,show:false,jab:null,jabs:[],hist:[]});
const snap=S=>{S.hist=[...S.hist,JSON.stringify(Object.fromEntries(FIELDS.map(f=>[f,S[f]])))].slice(-12)};
// رسالة للخاسر، وما تتعاودش حتى يكملو كامل. تبقى محسوبة من ماتش لماتش.
function tease(S){
  const used=S.jabs||[],free=JABS.map((_,i)=>i).filter(i=>!used.includes(i)),from=free.length?free:JABS.map((_,i)=>i);
  S.jab=from[Math.floor(Math.random()*from.length)];S.jabs=free.length?[...used,S.jab]:[S.jab];
}
function settle(S,win,gain){S.ph='result';S.jab=null;if(gain)tease(S);S.win=win;S.gain=gain;S.score[win]+=gain;S.show=false}
function count(S){ // كي يكملو كامل اللاعبين
  if(S.guess<S.cfg.players&&!S.open.every(Boolean))return;
  if(pot(S)>=goal(S)||S.open.every(Boolean))settle(S,S.turn,pot(S));else S.ph='steal';
}
const act={
  setup(S,cfg,mine){if(S.ph!=='setup'||!pctOk(cfg.pct))return;S.cfg=cleanCfg(cfg);S.mine=mine;S.ph='lobby'},
  back(S){if(S.ph==='lobby'||S.ph==='end')S.ph='setup'},
  begin(S,seen=[],rnd=Math.random){if(S.ph!=='lobby')return;
    S.round=1;S.had=[false,false];S.score=[0,0];S.used=[];S.hist=[];S.old=seen;S.q=draw(S,rnd);S.ph='pick'},
  choose(S,q){if(S.ph==='pick'&&q in bank(S)&&!S.used.includes(q))S.q=q},
  swap(S,rnd=Math.random){if(S.ph==='pick')S.q=draw(S,rnd)},
  send(S,t){if(S.ph!=='pick'||S.had[t])return;snap(S);S.used.push(S.q);S.turn=t;S.open=cur(S)[1].map(()=>false);S.guess=0;S.ph='answer'},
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
  next(S,rnd=Math.random){if(S.ph!=='result')return;snap(S);S.had[S.turn]=true;
    if(S.had[0]&&S.had[1]){if(S.round>=S.cfg.rounds){S.ph='end';S.jab=S.score[0]===S.score[1]?null:Math.floor(Math.random()*LAST.length);return}S.round++;S.had=[false,false]}
    S.q=draw(S,rnd);S.ph='pick'},
  undo(S){const h=S.hist.pop();if(h)Object.assign(S,JSON.parse(h))},
};
// أسئلة المنشط هي الأولى، ومن بعد اللي ما تلعبوش من قبل
function draw(S,rnd){
  const free=bank(S).map((_,i)=>i).filter(i=>!S.used.includes(i)&&i!==S.q),old=S.old||[];
  const first=free.filter(i=>i>=QUESTIONS.length),fresh=free.filter(i=>!old.includes(bank(S)[i][0]));
  const from=first.length?first:fresh.length?fresh:free;
  return from.length?from[Math.floor(rnd()*from.length)]:S.q;
}
// واش يشوف كل فريق. الأجوبة المغلوقة ما تخرجش من هاتف المنشط، وفريق ما يشوفش سؤال الآخر قبل السرقة.
function view(S,t){
  const v={ph:S.ph,round:S.round,rounds:S.cfg.rounds,names:S.cfg.names,score:S.score};
  if(S.ph==='result'||S.ph==='end')v.jab=S.jab;
  if(['answer','steal','result'].includes(S.ph)){
    Object.assign(v,{turn:S.turn,guess:S.guess,players:S.cfg.players,pot:pot(S),goal:goal(S),win:S.win,gain:S.gain});
    if(S.ph!=='answer'||t===S.turn){v.q=cur(S)[0];const p=pts(S);
      v.board=cur(S)[1].map((a,i)=>({p:p[i],open:S.open[i],a:S.open[i]||S.ph==='result'&&S.show?a:null}))}
  }
  return v;
}
if(typeof module!=='undefined')module.exports={CFG,defPct,cur,act,newRoom,view,points,pot,cleanCfg,pctOk,bank};
