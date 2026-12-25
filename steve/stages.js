"use strict";
/* ===== 章ごとのルール。全部「囲む」だけで解けるが、考えることが変わる ===== */
const FL={wood:['#a9683c','#9b5c34','#4a2a24'],stone:['#c3a88c','#b69a80','#5a4650'],night:['#8d6a78','#80606f','#33213f'],palace:['#cdb596','#c0a585','#54404a'],grass:['#7fa65a','#739a52','#2f4a3a'],deck:['#5f6382','#565a78','#22233c']};
const goalN=n=>q=>q.fol.length>=n,stN=(t,n)=>q=>[t,q.fol.length/n,`${q.fol.length} / ${n}`];
const keep=(q,n,k,o)=>{while(q.ents.filter(e=>!e.foe&&!e.need&&!e.sad).length<n)if(!q.add(pick(k||CIV),null,null,o))break};
const foe=(q,k,o={})=>q.add(k,null,null,{foe:1,far:4,...o});
const shell=(q,n,o={})=>{for(let i=0;i<n;i++){const a=i===0?[q.p.x,q.p.y]:[ri(CO),ri(RO)],[x,y]=a;q.mark(o.plus?[[x,y],[x+1,y],[x-1,y],[x,y+1],[x,y-1]]:[[x,y]],o.w||4,{q:.5})}};
const beam=(q,row,i,w=4)=>q.mark(Array.from({length:row?CO:RO},(_,k)=>row?[k,i]:[i,k]),w,{q:.8,sh:5});
const STAGES=[
{id:'work',tex:'wood',name:'The First Circle',place:"The Clockmaker's Shop",bg:'bg_work',floor:FL.wood,song:'work',par:110,at:[3,6],clear:'You made a circle!',
 init(q){q.tu=0;q.ents.push();q.hint='Feel the beat! When the ring closes\non your feet, press an arrow or swipe';},
 tick(q){const h=(t,f)=>{q.tu++;q.hint=t;f&&f()};
  if(q.tu===0&&q.perf+q.good>=6&&q.steps>=5)h('Nice! Now walk all the way around\nGrandpa and step on your own light',()=>q.add('old',...(q.p.y>4?[4,3]:[4,6])));
  else if(q.tu===1&&q.fol.length>=1)h('He is smiling! He joined your line.\nNow circle two people at once',()=>{const y=q.p.y>4?2:6,x=q.p.x>3?2:4;for(const[i,k]of[[0,'green'],[1,'brown']]){const c=q.near(x+i,y);c&&q.add(k,...c)}});
  else if(q.tu===2&&q.fol.length>=3)h('Bigger circles, more points!\nYou are ready. Press BIG POSE!',()=>{q.gauge=q.need;for(const k of['blue','plum']){const c=q.near(q.p.x+(k==='blue'?2:-2),q.p.y);c&&q.add(k,...c)}});
  if(q.tu===3&&q.fol.length<5){if(q.ents.length&&q.gauge<q.need&&q.n%8===0&&q.stun<q.n)q.hint='Circle everyone who is left'}},
 goal:q=>q.tu===3&&q.fol.length>=5,status:q=>['Dance with 5 friends',q.fol.length/5,`${q.fol.length} / 5`]},
{id:'port',tex:'stone',name:'The Sad Princess',place:'Harbor Square',bg:'bg_port',floor:FL.stone,song:'port',par:140,at:[1,7],obst:[[0,0],[7,0],[0,4],[7,5]],ob:'barrel',clear:'She laughed!',
 init(q){q.add('hime',4,3,{need:5});for(const[x,y]of[[2,2],[5,6],[6,2]])q.add(pick(CIV),x,y);q.hint='The Princess wants to see a real party.\nBring 5 friends, then circle her'},
 tick(q,n){if(n===20)q.hint=null;if(n%6===0&&q.fol.length<7)keep(q,3)},
 goal:q=>q.fol.some(e=>e.k==='hime'),status:q=>[q.fol.length<5?'Find 5 friends':'Circle the Princess!',q.fol.length/5,`${Math.min(5,q.fol.length)} / 5`]},
{id:'guard',tex:'stone',name:'Here Come the Guards',place:'Harbor Square',bg:'bg_port',floor:FL.stone,song:'castle',par:150,at:[3,7],obst:[[2,4],[5,4]],ob:'barrel',clear:'Even the guards dance!',
 init(q){q.hint='Guards break your line! Red boxes show\nwhere they step next. Circle them too!';foe(q,'guard',{dir:'R'});foe(q,'guard',{dir:'D'});keep(q,3)},
 tick(q,n){if(n===24)q.hint=null;if(n%6===0)keep(q,3);if(n%16===0&&q.ents.filter(e=>e.foe).length<3)foe(q,'guard')},goal:goalN(7),status:stN('Make a line of 7',7)},
{id:'fest',tex:'nstone',name:'Festival of Lights',place:'The Square at Night',bg:'bg_fest',floor:FL.night,song:'fest',par:0,at:[3,5],obst:[[0,2],[7,2],[0,7],[7,7]],ob:'lamp',clear:'What a night!',
 init(q){q.len=128;q.goalS=2500;q.hint='Make big circles! Get 2,500 points\nbefore the song ends';keep(q,7)},
 tick(q,n){if(n===20)q.hint=null;if(n%2===0)keep(q,7);if(n===48||n===84)foe(q,'guard');if(q.fol.length>=14){const k=q.fol.length;for(const e of q.fol)burst(e.dx,e.dy-20,5,PETAL);q.fol=[];q.trail.length=1;q.score+=k*150;pop(`Big Parade! +${k*150}`,160,BY+80,{z:17,d:1.5});S.win()}
  if(n>=q.len&&q.score<q.goalS){pop('Time is up!',160,BY+110,{z:20});q.end(false)}},
 goal:q=>q.n>=q.len&&q.score>=q.goalS,status:q=>[`${Math.max(0,q.len-q.n)} beats left`,q.score/q.goalS,'2,500'],three:q=>q.score>=7000,threeT:'Get 7,000 points'},
{id:'evac',tex:'nstone',name:'The Night of the Airship',place:'The Square on Fire',bg:'bg_evac',floor:FL.night,song:'night',par:170,at:[2,5],obst:[[3,2],[4,6]],ob:'crate',gate:[7,4],clear:'Everyone is safe!',
 init(q){q.hint='Lead the people to the EXIT!\nRed tiles will blow up. Get away!';keep(q,5)},
 tick(q,n){if(n===20)q.hint=null;if(n%4===0)keep(q,5);if(n>10&&n%4===0)shell(q,2+(n>70),{plus:n>50&&n%8===0});if(n===56)foe(q,'chaser')},goal:q=>q.banked>=10,status:q=>['Save 10 people',q.banked/10,`${q.banked} / 10`,TEAL]},
{id:'hill',tex:'grass',name:'The Chase',place:'The House on the Hill',bg:'bg_hill',floor:FL.grass,song:'hill',par:160,at:[3,7],obst:[[1,2],[6,2],[1,6],[6,6]],ob:'barrel',clear:'They stopped chasing!',
 init(q){q.hint='Soldiers in green run after Steve.\nLet them come close, then circle them!';foe(q,'chaser',{per:3});foe(q,'chaser',{per:3});keep(q,2)},
 tick(q,n){if(n===24)q.hint=null;if(n%8===0)keep(q,2);const c=q.ents.filter(e=>e.foe).length;if(n%8===4&&c<3)foe(q,n%16===4?'chaser':'guard',{per:n%16===4?3:2});q.cs=q.fol.filter(e=>e.k==='chaser'||e.k==='guard').length},
 goal:q=>q.fol.filter(e=>e.k==='chaser'||e.k==='guard').length>=4,status:q=>{const c=q.fol.filter(e=>e.k==='chaser'||e.k==='guard').length;return['Win over 4 soldiers',c/4,`${c} / 4`]}},
{id:'dock',tex:'metal',name:'Iron Rain',place:"The Army's Harbor",bg:'bg_battle',floor:FL.deck,song:'dock',par:180,at:[3,7],obst:[[0,0],[7,0],[0,8],[7,8]],ob:'crate',clear:'The guns are quiet!',
 init(q){q.hint='The big guns hit whole rows!\nStay off the red and make a line of 8';keep(q,4);foe(q,'guard')},
 tick(q,n){if(n===20)q.hint=null;if(n%5===0)keep(q,4);if(n>8&&n%8===0)beam(q,n%16===0,n%16===0?q.p.y:q.p.x,5);if(n>40&&n%8===4)shell(q,2);if(n%20===10&&q.ents.filter(e=>e.foe).length<2)foe(q,pick(['guard','chaser']),{per:n>50?2:3})},goal:goalN(8),status:stN('Make a line of 8',8)},
{id:'boss',tex:'metal',name:'The Iron Knight',place:'The Burning Harbor',bg:'bg_battle',floor:FL.deck,song:'boss',par:240,at:[3,7],clear:'The door is open',boss:1,
 init(q){q.bs={x:3,y:2,hp:3,max:3,dx:cx(3)+TW/2,dy:cy(3),hit:-9};q.hint='He is big! Make a circle of 12 steps\naround him, 3 times. Long lines help!';keep(q,3)},
 tick(q,n){const b=q.bs;if(n===20)q.hint=null;if(b.down)return;if(b.mv&&n>=b.mv){b.mv=0;const o=[[1,1],[5,1],[3,3],[1,5],[5,5],[3,1]].filter(([x,y])=>(x!==b.x||y!==b.y)&&[[0,0],[1,0],[0,1],[1,1]].every(a=>{const u=x+a[0],v=y+a[1];return!q.at(u,v)&&!(q.p.x===u&&q.p.y===v)&&!q.trail.slice(0,q.fol.length+1).some(t=>t[0]===u&&t[1]===v)}));if(o.length)[b.x,b.y]=pick(o)}
  if(n%6===0)keep(q,3);if(n<8||n<q.stun)return;const ph=b.max-b.hp;
  if(n%8===0)shell(q,2+ph,{plus:ph>0});if(ph>=1&&n%16===4)beam(q,n%32===4,n%32===4?q.p.y:q.p.x,5);
  if(ph>=2&&n%16===12){const c=[];for(let y=b.y-1;y<=b.y+2;y++)for(let x=b.x-1;x<=b.x+2;x++)if(!q.onBoss(x,y))c.push([x,y]);q.mark(c,5,{q:.9,sh:6})}
  if(ph>=1&&n%24===20&&q.ents.filter(e=>e.foe).length<ph)foe(q,'chaser',{per:3})},
 bossHit(q){const b=q.bs;b.hp--;b.hit=T;q.marks=[];q.stun=q.n+6;shake=6;S.boom();q.score+=1500*q.mult();burst(b.dx,b.dy-40,40,PETAL,160);pop(['','His armor is glowing!','He is slowing down!'][b.hp]||'You reached him!',b.dx,b.dy-80,{z:18,d:1.4});if(b.hp<=0)b.down=1;else b.mv=q.n+3},
 goal:q=>q.bs.down,status:q=>['Circle the Knight',q.fol.length/6,`${q.fol.length} friends`,ROSE]}
];
const ENDLESS={id:'endless',tex:'nstone',name:'Dance All Night',place:'The Endless Festival',bg:'bg_fest',floor:FL.night,song:'fest',at:[3,5],obst:[[0,2],[7,6]],ob:'lamp',endless:1,
 init(q){q.wv=1;q.got=0;q.wg=6;q.rt=1;keep(q,5)},
 onCap(q,ok){q.got+=ok.length;if(q.got>=q.wg){q.got=0;q.wv++;q.wg=Math.min(16,6+q.wv);const k=q.fol.length;q.score+=k*k*20;for(const e of q.fol)burst(e.dx,e.dy-20,5,PETAL);q.fol=[];q.marks=[];q.rt=Math.min(1.3,q.rt+.03);Clock.tempo(q.rt);setTimeout(()=>pop(`Night ${q.wv}! Faster!`,160,BY+70,{z:18,d:1.6}),300);if(q.wv%4===0&&q.hearts<q.maxH)q.hearts++;if(q.wv%2===1)q.wantUp=1}},
 tick(q,n){const w=q.wv;if(n%4===0)keep(q,Math.min(7,4+(w>>1)));if(n%6===0&&q.ents.filter(e=>e.foe).length<Math.min(5,(w+1)>>1))foe(q,w>2&&ri(2)?'chaser':'guard',{per:w>5?2:3});if(w>1&&n%8===0)shell(q,1+(w>>1),{plus:w>4});if(w>3&&n%16===4)beam(q,ri(2),ri(8),5)},
 goal:()=>false,status:q=>[`Night ${q.wv}`,q.got/q.wg,`${q.got} / ${q.wg}`]};
