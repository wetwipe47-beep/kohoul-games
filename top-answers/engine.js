// منطق اللعبة، بلا شاشة وبلا شبكة. هاتف المنشط وحدو يشغلو.
// كل سؤال لفريق واحد: يقولو أجوبة بالصوت، والمنشط يفتح الخانة ولا يحسب غلطة.
const ROUNDS=4, TURNS=ROUNDS*2, MAXX=3;
// كل سؤال فيه 100 نقطة، باش الفرق يتعادلو مهما كان عدد الأجوبة
const PTS={4:[40,30,20,10],5:[35,25,20,12,8],6:[30,24,18,13,9,6],7:[28,22,17,13,9,7,4]};
const newGame=(order,names=['',''])=>({ph:names[0]&&names[1]?'ready':'lobby',n:0,order,names,score:[0,0],open:[],x:0});
const cur=S=>QUESTIONS[S.order[S.n]], round=S=>Math.floor(S.n/2)+1, mult=S=>round(S)===ROUNDS?2:1;
const pts=S=>PTS[cur(S)[1].length].map(p=>p*mult(S));
const act={
  join(S,t,name){name=String(name).trim().slice(0,18);if(!name)return;S.names[t]=name;if(S.ph==='lobby'&&S.names[0]&&S.names[1])S.ph='ready'},
  swap(S){if(S.ph==='ready'&&S.order.length>TURNS)S.order.push(...S.order.splice(S.n,1))},
  start(S){if(S.ph==='ready'){S.ph='play';S.open=cur(S)[1].map(()=>false);S.x=0}},
  // ضغطة ثانية ترجع الخانة، إذا المنشط غلط
  slot(S,i){if(S.ph!=='play'||!(i in S.open)||(!S.open[i]&&S.x>=MAXX))return;
    S.open[i]=!S.open[i];S.score[S.n%2]+=S.open[i]?pts(S)[i]:-pts(S)[i]},
  wrong(S){if(S.ph==='play'&&S.x<MAXX)S.x++},
  unwrong(S){if(S.ph==='play'&&S.x>0)S.x--},
  finish(S){if(S.ph==='play')S.ph='done'},
  next(S){if(S.ph!=='done')return;if(S.n>=TURNS-1)S.ph='end';else{S.n++;S.ph='ready'}},
};
// واش يشوفو الفرق: الأجوبة المغلوقة ما تخرجش من هاتف المنشط
function pub(S){
  const v={ph:S.ph,n:S.n,round:round(S),turn:S.n%2,mult:mult(S),names:S.names,score:S.score};
  if(S.ph==='play'||S.ph==='done'){
    v.q=cur(S)[0];v.x=S.x;
    v.board=cur(S)[1].map((a,i)=>({p:pts(S)[i],open:S.open[i],a:S.open[i]||S.ph==='done'?a:null}));
  }
  return v;
}
if(typeof module!=='undefined')module.exports={newGame,act,pub,PTS,TURNS};
