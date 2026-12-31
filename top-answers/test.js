const fs=require('fs'),assert=require('assert'),d=__dirname;
const m=new (require('module'))('x');m._compile(fs.readFileSync(d+'/questions.js','utf8')+'\n'+fs.readFileSync(d+'/engine.js','utf8')+'\nmodule.exports.QUESTIONS=QUESTIONS;module.exports.TOPICS=TOPICS',d+'/x.js');
const {aloud,topics,topicOf,free,can,left,CFG,defPct,cur,act,newRoom,view,points,pot,cleanCfg,pctOk,bank,QUESTIONS:Q,TOPICS}=m.exports,eq=assert.deepEqual;
assert.equal(TOPICS.length,13);for(let t=0;t<12;t++)assert(Q.filter(q=>q[2]===t).length>=30);assert.equal(new Set(Q.map(q=>q[0])).size,Q.length);
Q.forEach(q=>{assert.equal(q[1].length,8,q[0]);assert.equal(new Set(q[1]).size,8)});
for(let k=2;k<8;k++){const c=cleanCfg({...CFG,players:k,pct:[]});assert.equal(c.pct.length,k+1);assert(pctOk(c.pct));for(let n=2;n<=k+1;n++)for(const total of[10,100,333]){const p=points({...c,total},n);assert.equal(p.reduce((a,b)=>a+b),total);p.forEach((x,i)=>assert(!i||x<=p[i-1]))}}
eq(CFG.pct,[31,24,18,15,12]);assert(!pctOk([100,0])&&!pctOk([50,51]));
eq(cleanCfg({...CFG,players:[4,4],pct:[25,20,15,12,10,8,6,4]}),CFG); // إعدادات قديمة
assert.equal(cleanCfg({...CFG,players:99}).players,7);eq(cleanCfg({...CFG,pct:[40,30,15,10,5]}).pct,[40,30,15,10,5]);
const mk=(mine=[],c={})=>{const S=newRoom(['1','2'],'9');act.setup(S,{...CFG,...c},mine);act.begin(S);return S};
const snd=(S,t)=>{assert.equal(S.ph,'topic');assert.equal(S.turn,t);act.topic(S,topics(S).at(-1));act.send(S)};
let S=mk();assert.equal(S.ph,'topic');
// وصلو للمعدل: 31+24+18+15=88
snd(S,0);const [t,a]=cur(S);assert.equal(a.length,5);
assert(!JSON.stringify(view(S,1)).includes(t));assert(JSON.stringify(view(S,0)).includes(t));assert(!a.some(x=>JSON.stringify(view(S,0)).includes(JSON.stringify(x))));
[0,1,2,3].forEach(i=>act.slot(S,i));assert.equal(S.ph,'result');eq(S.score,[88,0]);
act.undo(S);assert.equal(S.ph,'answer');eq(S.score,[0,0]);act.undo(S);act.undo(S);act.wrong(S);act.wrong(S);act.wrong(S);
// 31 برك: سرقة ناجحة تدي 31 + الجواب
assert.equal(S.ph,'steal');assert(JSON.stringify(view(S,1)).includes(t));act.slot(S,0);assert.equal(S.ph,'steal');act.slot(S,4);eq(S.score,[0,43]);assert.equal(S.win,1);
// سرقة فاشلة: الفريق الأول يحتفظ
act.undo(S);act.wrong(S);eq(S.score,[31,0]);assert(!JSON.stringify(view(S,0)).includes(JSON.stringify(a[4])));act.show(S);assert(JSON.stringify(view(S,0)).includes(JSON.stringify(a[4])));
act.next(S);act.send(S);assert.equal(S.ph,'topic','بلا مجال ما كانش سؤال');act.topic(S,S.done[0]);assert.equal(S.ph,'topic','المجال اللي تلعب مغلوق');
{const v=view(S,0);assert.equal(v.turn,1);assert.equal(v.topics.filter(x=>!x[2]).length,1);act.topic(S,3);assert.equal(S.topic,3);const q=cur(S)[0];for(const t of[0,1])assert(!JSON.stringify(view(S,t)).includes(q),'السؤال عند المنشط برك');const o=S.q;act.swap(S);assert(S.q!==o&&topicOf(S,S.q)===3);act.choose(S,o);assert.equal(S.q,o);act.choose(S,0);assert.equal(S.q,o);act.undo(S);assert.equal(S.ph,'topic');assert.equal(S.done.length,1);act.topic(S,3);act.send(S)}
// ماتش كامل، بلا ما يتعاود سؤال
let turn=1;while(S.ph!=='end'){if(S.ph==='topic')snd(S,turn);turn=1-turn;while(['answer','steal'].includes(S.ph))act.wrong(S);act.next(S)}
assert.equal(S.used.length,10);assert.equal(new Set(S.used).size,10);assert.equal(S.round,5);assert.equal(new Set(S.done).size,10);
// المجالات كملو: يعاودو يتفتحو. والأسئلة ما تتعاودش من ماتش لماتش حتى يكملو
{const seen=[];for(let i=0;i<3;i++){S=newRoom(['1','2'],'9');act.setup(S,{...CFG,rounds:10},[]);act.begin(S,[...seen]);while(S.ph!=='end'){if(S.ph==='topic'){act.topic(S,topics(S)[0]);seen.push(cur(S)[0]);act.send(S)}while(['answer','steal'].includes(S.ph))act.wrong(S);act.next(S)}}assert.equal(new Set(seen).size,60);
 S=mk();S.old=Q.map(q=>q[0]);act.topic(S,4);assert.equal(S.q,Q.findIndex(q=>q[2]===4),'الأقدم الأول')}
S=mk([['سؤالي',['أ','ب','ج']]],{players:5,pct:defPct(5)});snd(S,0);assert.equal(bank(S)[S.q][0],'سؤالي');[0,1,2].forEach(i=>act.slot(S,i));assert.equal(S.ph,'result');eq(S.score,[100,0]);
// الجوكرات: الدوبل قبل السؤال، والسارق يدي الدوبل
S=mk();assert(!can(S,0,'swap')&&!can(S,0,'extra')&&!can(S,0,'zz'));act.ask(S,1,'x2','a');eq(S.ask,{t:1,k:'x2',run:false});act.refuse(S);act.ask(S,1,'x2','a');assert.equal(S.ask,null,'نفس الطلب');assert(can(S,1,'x2'));
act.joker(S,1,'x2');assert(!can(S,1,'x2'));snd(S,0);assert.equal(S.joker,null);while(S.ph!=='result')act.wrong(S);act.next(S);
snd(S,1);assert.equal(S.joker.k,'x2');assert.equal(view(S,1).goal,140);assert(!can(S,1,'swap')&&!can(S,1,'extra'),'جوكر واحد في السؤال');
act.slot(S,0);[1,2,3].forEach(()=>act.wrong(S));assert.equal(S.ph,'steal');act.slot(S,1);eq(S.score,[110,0]);act.next(S);
// بدل السؤال: قبل أول جواب برك، وبلا تكرار
let q0=(snd(S,0),S.q);assert(!can(S,1,'swap'));act.joker(S,0,'swap');assert(S.q!==q0&&S.used.includes(q0)&&S.used.includes(S.q)&&S.guess===0);assert(!can(S,0,'extra'));act.undo(S);assert.equal(S.q,q0);assert(can(S,0,'swap'));act.wrong(S);assert(!can(S,0,'swap'));
// لاعب زايد: حتى بعد آخر جواب، يرجع الدور
[1,2,3].forEach(()=>act.wrong(S));assert.equal(S.ph,'steal');assert(!can(S,1,'extra'));act.joker(S,0,'extra');assert.equal(S.ph,'answer');assert.equal(view(S,0).players-S.guess,1);act.slot(S,0);assert.equal(S.ph,'steal');act.wrong(S);assert.equal(S.gain,31);
act.next(S);assert.equal(S.joker,null);
// القفل: وقت الجواب ولا وقت السرقة، الخصم ما ياخذش فرصة
for(const late of[0,1]){S=mk();snd(S,0);assert(!can(S,1,'lock'));act.slot(S,0);if(!late)act.joker(S,0,'lock');[1,2,3].forEach(()=>act.wrong(S));if(late){assert.equal(S.ph,'steal');act.joker(S,0,'lock')}
 assert.equal(S.ph,'result');eq(S.score,[31,0]);assert.equal(S.win,0);act.next(S);snd(S,1);assert.equal(S.joker,null)}
// الوقت: 40 و20، الطلب يحبسو، والرجوع يرجعو كيما كان
{const real=Date.now;let now=1e12;Date.now=()=>now;
 S=mk();snd(S,0);assert.equal(left(S),(48+aloud(S))*1e3);now+=(18+aloud(S))*1e3;assert.equal(left(S),30e3);act.time(S);assert.equal(S.ph,'answer');
 act.ask(S,0,'extra','n');now+=9e3;assert.equal(left(S),30e3);act.refuse(S);now+=1e3;assert.equal(left(S),29e3);
 act.slot(S,0);now+=5e3;act.undo(S);assert.equal(left(S),29e3);act.pause(S);now+=5e3;assert.equal(left(S),29e3);act.pause(S);
 now+=29e3;assert.equal(left(S),0);act.slot(S,0);assert.equal(S.ph,'answer');act.time(S);assert.equal(S.ph,'steal');assert.equal(left(S),23e3);
 now+=23e3;act.time(S);assert.equal(S.ph,'result');eq(S.score,[31,0]);assert.equal(left(S),null);act.undo(S);assert.equal(left(S),0);act.joker(S,0,'extra');assert.equal(S.ph,'answer');assert.equal(left(S),22e3);act.undo(S);act.time(S);
 act.next(S);snd(S,1);act.joker(S,1,'swap');assert.equal(left(S),(44+aloud(S))*1e3);
 S=mk([],{t1:0,t2:0});snd(S,0);assert.equal(left(S),null);act.time(S);assert.equal(S.ph,'answer');Date.now=real}
console.log('ok');
