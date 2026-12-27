"use strict";
/* ===== 会話・メニュー・進行 ===== */
const TITLED=/^s_(lake1|clock|crash)/;
const FULL_SONGS=true;
let pic=null;
function drawPic(){const y0=clamp((H-330)/2,14,170);g.fillStyle=pic.bg||'#1a1030';g.fillRect(-OX,0,W,H);const i=im[pic.k];if(!i)return y0;const [sy,sh]=cropOf();
  g.save();g.globalAlpha=.28;g.filter='blur(14px)';g.imageSmoothingEnabled=true;const s=Math.max(W/320,H/sh)*1.1;gimg(i,0,sy,320,sh,160-160*s,H/2-sh*s/2,320*s,sh*s);g.restore();
  g.save();g.beginPath();g.rect(0,y0,320,sh);g.clip();gimg(i,0,sy,320,sh,0,y0,320,sh);const fy=NBG(pic.k)?26:0;
  for(const c of [...(pic.cast||[])].sort((a,b)=>a[2]-b[2])){const p=c[3]===undefined?0:c[3]<0?1+((T*2.2+c[1])&3):c[3];chr(c[0],p,c[1],y0+c[2]+fy,{flip:c[4],gray:c[5],jy:c[3]<0?Math.abs(Math.sin(T*7+c[1]))*3:Math.sin(T*2.5+c[1])*.5})}
  if(pic.fx)pic.fx(y0,sh);g.restore();g.fillStyle=GOLD;g.fillRect(0,y0+sh,320,2);g.fillRect(0,y0-2,320,2);return y0+sh}
const NBG=k=>/^(bg|c)_/.test(k),cropOf=()=>pic.crop||(NBG(pic.k)?[18,166]:TITLED.test(pic.k)?[28,136]:/^s_(hatch|refuse|circle|wake|summit|letters|onehill)/.test(pic.k)?[0,158]:[0,164]);
const show=(k,o={})=>{pic={k,...o};scene=drawPic};
let skipAll=false;
const clearIn=()=>{on.dir=on.act=on.tap=on.esc=null};
function say(name0,txt0){if(skipAll)return Promise.resolve();return new Promise(r=>{let name,L,n,lg;const put=()=>{lg=store.lang;name=tr(name0);const t=tr(txt0);L=t.split('\n');n=t.length};put();const t0=T+.12;let full=false,lc=0;
  over=()=>{if(lg!==store.lang){put();full=true}const y=clamp((H-330)/2,14,170)+(pic?cropOf()[1]:164)+20;let k=full?999:Math.max(0,(T-t0)*(isJa()?28:48)|0);if(!full&&k>lc&&k<n){lc=k;if(k%3===0)S.type()}if(k>=n)full=true;
   panel(8,y,304,34+L.length*22);if(name){g.font=`800 12px ${FONT}`;const w=g.measureText(name).width+20;rr(18,y-11,w,21,7,GOLD,INK,1.5);text(name,28,y+4,{s:12,c:INK,b:0})}
   L.forEach((l,i)=>{text(l.slice(0,Math.max(0,k)),22,y+32+i*22,{s:14,w:600,b:0});k-=l.length+1});if(full){g.fillStyle=GOLD;const u=y+26+L.length*22+Math.sin(T*6)*1.5;g.beginPath();g.moveTo(288,u-5);g.lineTo(300,u-5);g.lineTo(294,u+1);g.fill()}
   text('Skip',312,Math.max(12,y-6),{a:'right',s:11,c:'#c9bfe0'})};
  const nx=(x,yy)=>{if(yy!==undefined&&x>262&&Math.abs(yy-clamp((H-330)/2,14,170)-(pic?cropOf()[1]:164)-10)<20){skipAll=true}else if(!full){full=true;return}clearIn();over=null;S.ui();r()};on.dir=()=>{};on.act=()=>nx();on.tap=nx;on.esc=()=>{skipAll=true;full=true;nx()}})}
/* 縦に並ぶ大きなボタン。d は説明、go があれば画面を閉じずにその場で実行する */
/* どの画面からでもタイトルへ。踊っている最中だけは、まず一時停止して確かめる */
function goMenu(){if(atTop)return;if(G&&!G.over&&Clock.on&&!paused){pauseGame();return}
  epoch++;if(onLeave){const f=onLeave;onLeave=null;f()}if(G){clearInterval(G.upT);G.over=true;G.done=null}Clock.stop();storyStop();paused=teaching=false;G=null;skipAll=false;shake=0;parts.length=pops.length=0;clearIn();over=null;S.ok();if(ac&&ac.state!=='running')ac.resume();title()}
function menu(title,items,o={}){return new Promise(r=>{let i=o.i||0;const h=o.h||(items[0].d!==undefined?54:42),gp=8,prev=scene,tot=items.length*(h+gp)+(title?34:0);const top=()=>o.y!==undefined?o.y(tot):Math.max(10,(H-tot)/2),t0=T;
  const rows=()=>{const y=top()+(title?34:0);return items.map((_,k)=>y+k*(h+gp))};
  const go=k=>{if(items[k].off){S.bad();return}if(items[k].go){items[k].go();return}clearIn();over=null;S.ok();r(k)};
  over=()=>{if(!o.clear){g.fillStyle='rgba(20,10,34,.6)';g.fillRect(-OX,0,W,H)}o.draw&&o.draw(top());if(title)text(title,160,top()+20,{a:'center',s:18,c:GOLD});rows().forEach((y,k)=>{const it=items[k],s=k===i,e=Math.min(1,(T-t0)*5-k*.25);if(e<=0)return;g.globalAlpha=e*(it.off?.45:1);rr(30,y+3,260,h,12,'#1a1030');rr(30,y,260,h,12,s?GOLD:'#372a5e',s?CREAM:'#7a68ad',1.8);const c=s?INK:CREAM;if(it.d!==undefined){text(it.t,46,y+23,{s:15,c,b:0});text(it.d,46,y+42,{s:12,c,b:0,w:600});if(it.r)text(it.r,276,y+23,{a:'right',s:13,c:s?INK:GOLD,b:0})}else text(it.t,160,y+h/2+5.5,{a:'center',s:15,c,b:0});g.globalAlpha=1})};
  on.dir=d=>{if(d==='U'||d==='D'){do i=(i+(d==='D'?1:items.length-1))%items.length;while(items[i].off);S.ui()}};on.act=()=>{if(T-t0>.25)go(i)};on.tap=(x,y)=>{if(T-t0<.25||(o.tap&&o.tap(x,y)))return;const k=rows().findIndex(v=>y>=v-3&&y<v+h+4);if(k>=0&&x>20&&x<300){i=k;go(k)}};on.esc=o.esc?()=>{clearIn();over=null;r(-1)}:null})}
/* ---- バンドのサイトへの案内 ---- 次のライブは公式サイトの Upcoming 表から読むので、サイトを直せばここも変わる */
/* アクセス計測（GoatCounter）。each は同じ人の2回目以降も数える */
const stat=(p,each)=>{try{window.goatcounter.count({path:p,title:p,event:true,no_session:!!each})}catch(e){}};
const GAME_URL='https://aotphud.github.io/steve/';
let nextLive=null;
async function loadLive(){try{const r=await fetch('../',{cache:'no-cache'});if(!r.ok)return;const doc=new DOMParser().parseFromString(await r.text(),'text/html'),today=new Date(Date.now()+9*36e5).toISOString().slice(0,10).replace(/-/g,'.');
  const rows=[...doc.querySelectorAll('#live ~ table.t')].filter(t=>t.id!=='pastt').flatMap(t=>[...t.rows]).map(row=>{const[a,b]=row.cells;if(!b)return null;b.querySelectorAll('br').forEach(x=>x.replaceWith('\n'));const L=b.textContent.split('\n').map(s=>s.trim());return{date:a.textContent.trim(),place:L[0],open:L.find(s=>/^OPEN/.test(s))||'',solo:L.some(s=>s.includes('個人枠'))}});
  nextLive=rows.filter(v=>v&&/^\d{4}\.\d\d\.\d\d/.test(v.date)&&v.date.slice(0,10)>=today).sort((a,b)=>a.date<b.date?-1:1)[0]||null}catch(e){}}
/* 押した瞬間に呼ぶこと（後から開くとブラウザに止められる）。開けなければ同じ画面で移動する */
const openPage=u=>{S.ok();const w=window.open(u,'_blank');if(w)try{w.opener=null}catch(e){}else location.href=u};
const openLive=()=>{stat('game-live');openPage('../#live')};
const LB={x:10,w:300,h:40};
const liveHit=(x,y,top)=>x>=LB.x&&x<=LB.x+LB.w&&y>=top&&y<=top+LB.h;
function fitText(s,x,y,max,o){let z=o.s;for(;z>7;z-=.5){g.font=`${o.w||800} ${z}px ${FONT}`;if(g.measureText(s).width<=max)break}text(s,x,y,{...o,s:z,raw:1})}
function liveBanner(top){const v=nextLive;rr(LB.x,top+3,LB.w,LB.h,11,'#1a1030');rr(LB.x,top,LB.w,LB.h,11,'#372a5e',GOLD,1.8);rr(LB.x+6,top+7,66,LB.h-14,8,GOLD);
  fitText(tr(v?'Next live':'Our band'),LB.x+39,top+24,60,{a:'center',s:12,c:INK,b:0});
  fitText(v?`${v.date}  ${v.place}`:'Aftermaths of the perfect horizontal urban development',LB.x+80,top+17,196,{s:13,b:0});
  fitText(v?[v.open,v.solo?tr('Members play solo'):''].filter(Boolean).join(' ・ ')||tr('See the website'):tr('See the website'),LB.x+80,top+32,196,{s:10.5,b:0,w:600,c:'#c9bfe0'});
  g.fillStyle=GOLD;g.beginPath();g.moveTo(LB.x+284,top+14);g.lineTo(LB.x+291,top+20);g.lineTo(LB.x+284,top+26);g.fill()}
/* 物語を最後まで見た人だけに出す */
const liveCard=()=>{skipAll=false;return menu('Come and dance with us!',[{t:'See live info',go:openLive},{t:'Back to title'}],{y:t=>(H-t)/2+30,draw:y=>liveBanner(y-52),tap:(x,y)=>{if(!liveHit(x,y,(H-134)/2+30-52))return false;openLive();return true}})};
function shareX(q){stat('game-share-x');const s=q.score.toLocaleString(),t=isJa()?`「夜通しの祭り」で${s}点！（第${q.wv}夜・最大の輪${q.big}人）\nSteve vs the traditional dance #アフタマちゃん`:`I scored ${s} on Night ${q.wv} of Dance All Night! Biggest circle: ${q.big}\nSteve vs the traditional dance #アフタマちゃん`;
  openPage(`https://x.com/intent/post?text=${encodeURIComponent(t)}&url=${encodeURIComponent(GAME_URL)}`)}
/* ---- 1ステージ ---- */
function bindGame(){on.tap=null;on.dir=(d,l)=>G.dir(d,l);on.act=(x,y)=>{if(x>284&&y<36)pauseGame();else G.act()};on.esc=pauseGame}
async function pauseGame(){if(paused||!G||G.over)return;paused=true;G.hold=true;clearIn();if(ac)await ac.suspend();const k=await menu('Taking a Break',[{t:'Keep dancing'},{t:'Start over'},{t:'Back to title'}]);paused=false;if(ac)await ac.resume();const q=G;q.hold=false;if(k===0)bindGame();else{q.over=true;Clock.stop();q.done(k===1?'retry':'quit')}}
async function play(st,ups){storyStop();for(;;){G=new Game(st,ups);const q=G;st.init(q);scene=drawGame;pic=null;over=null;cut('#1a1030',2);bindGame();
  const t0=T;over=()=>{const k=T-t0;if(k>2.3){over=null;return}g.globalAlpha=clamp(Math.min(k*5,(2.3-k)*4),0,1);rr(-OX,BY+88,W,58,0,'rgba(34,22,48,.88)');text(st.track?'♪ '+st.track:st.place,160,BY+107,{a:'center',s:11,c:GOLD});text(st.name,160,BY+132,{a:'center',s:21});g.globalAlpha=1};
  const ld=Clock.load(st.song);await sleep(900);{const e=epoch;await ld;if(e!==epoch)return new Promise(()=>{})}if(!q.over){const p=new Promise(r=>q.done=r);Clock.start(st.song,st.bpm);stat('game-play-'+st.id,1);
   if(st.endless)q.upT=setInterval(async()=>{if((q.wantUp||q.lesson)&&!q.over&&!paused){const up=q.wantUp;q.wantUp=0;paused=true;q.hold=true;if(ac)await ac.suspend();if(up){const u=await pickUp(q.ups,q.st.streak&&['quick']);if(u)q.ups.push(u);if(u==='heart'){q.maxH++;q.hearts++}}if(q.lesson){q.lesson=0;await lesson(q)}else if(ac)await ac.resume();if(q.over)return;paused=false;q.hold=false;bindGame()}},200);
   const r=await p;clearInterval(q.upT);Clock.stop();clearIn();over=null;
   if(r===true&&!st.endless)stat('game-clear-'+st.id,1);
   if(r==='retry')continue;if(r==='quit'){G=null;return null}
   if(st.endless){const nb=q.score>store.best;store.best=Math.max(store.best,q.score);save();const k=await menu(nb&&q.score?'New best!':'Great dancing!',[{t:'One more time'},{t:'Share on X',off:!q.score,go:()=>shareX(q)},{t:'Back to title'}],{tap:(x,y)=>{if(!liveHit(x,y,H/2+134))return false;openLive();return true},draw:y=>{liveBanner(H/2+134);text(`Night ${q.wv}   ${q.score.toLocaleString()}`,160,y-34,{a:'center',s:19});text(`Biggest circle ${q.big}   Best ${store.best.toLocaleString()}`,160,y-13,{a:'center',s:12})},y:t=>(H-t)/2+20});if(k===0)continue;G=null;return null}
   if(!r){const k=await menu('Shall we dance again?',[{t:'Start over'},{t:store.easy?'Turn off Easy':'Try again on Easy'},{t:'Back to title'}]);if(k===1){store.easy=store.easy?0:1;save()}if(k===2){G=null;return null}continue}
   await result(q);const x=q;G=null;return x}}}
/* 拍子が変わる夜の前に、スティーブが踊ってみせ、いっしょに練習する。失敗はなく、いつでも飛ばせる */
async function lesson(q){const m=meterOf(q.wv),r=tempoOf(q.wv),N=m.g.length,ep=epoch,need=Math.ceil(8/N)*N;teaching=true;Clock.stop();if(ac)await ac.resume();if(ep!==epoch)return;
  over=null;skipAll=false;cut('#1a1030',2);show('bg_fest',{cast:[['steve',160,130,-1]]});
  await say('Steve',`From tonight, we dance in ${meterName(m)}!`);await say('Steve',m.d);const grow=q.wv>50&&BIG===1;if(grow)await say('Steve','And look, the square got bigger!\nTwice as wide, twice as tall.');
  if(!skipAll)await new Promise(done=>{let hits=0,jd=null,hn=-1,pose=0,face=1,last=-9;pic=null;Clock.run(m,r,0);Clock.layer=3;
    const fin=()=>{clearIn();over=null;done()},len=k=>m.g[((k%N)+N)%N]/m.q/4;
    scene=()=>{backdrop('bg_fest',FL.night);const b=Clock.beat(),n=Math.floor(b),fr=b-n,mine=b>=need-.5,cy0=H*.5;
      if(!mine&&n>=0&&n!==last){last=n;pose=1+(n&3);face=n&1?1:-1;S.step(true,n)}
      fitText(meterName(m),160,58,240,{a:'center',s:34,c:GOLD});text(b<0?'Listen...':mine?'Now you! Move on every beat':'Watch my feet!',160,84,{a:'center',s:14});
      meterPips(160,100,Math.min(280,m.len/m.q*14),b,14);
      const k=1-fr;g.strokeStyle='rgba(255,246,223,.8)';g.lineWidth=2.4;g.beginPath();g.ellipse(160,cy0,22+48*k,10+22*k,0,0,7);g.stroke();g.strokeStyle=GOLD;g.beginPath();g.ellipse(160,cy0,22,10,0,0,7);g.stroke();
      chr('steve',b<0?0:pose,160,cy0,{z:1.5,flip:face<0,jy:Math.max(0,1-fr*3)*10});
      if(b>=0&&fr<.6)text(len(n)>1?'Looong':len(n)<1?'Ta!':'Short',160,cy0-86,{a:'center',s:17,c:len(n)>1?TEAL:len(n)<1?ROSE:CREAM});
      if(jd&&T-jd.t<.4)text(jd.s,160,cy0-70,{a:'center',s:13,c:jd.c});
      if(mine)text(`${Math.min(hits,need)} / ${need}`,160,cy0+36,{a:'center',s:15,c:GOLD});
      text('Skip',312,20,{a:'right',s:13,c:'#c9bfe0'});drawPad(null);
      if(mine&&(hits>=need||b>=need*4))fin()};
    const hit=(d,lead)=>{const b=Clock.beat(lead||0),n=Math.round(b),er=Clock.err(b,n);if(n<need||n===hn)return;hn=n;const a=Math.abs(er);if(a>q.win()){jd={s:er<0?'Too early':'Too late',c:ROSE,t:T};S.bad();return}
      const p=a<.055;hits++;pose=1+(n&3);if(d==='L')face=-1;if(d==='R')face=1;jd={s:p?'Perfect!':'Good',c:p?GOLD:CREAM,t:T};S.step(p,hits)};
    on.dir=hit;on.act=(x,y)=>{if(y!==undefined&&x>262&&y<34)fin();else hit()};on.esc=fin});
  skipAll=false;pic=null;over=null;teaching=false;scene=drawGame;cut('#1a1030',2);q.marks=[];if(grow)q.grow();Clock.run(m,r,q.n+1);setTimeout(()=>pop(`Night ${q.wv}! ${meterName(m)}`,160,BY+70,{z:18,d:1.6}),300)}
async function result(q){const st=q.st,ac2=Math.round(100*q.perf/Math.max(1,q.perf+q.good+q.off));const s=[[1,'Finish the dance'],[q.hurt===0,'Never get hit'],[st.three?st.three(q):q.n<=st.par,st.threeT||`Finish in ${st.par} beats`]];const n=s.filter(a=>a[0]).length;store.stars[st.id]=Math.max(store.stars[st.id]||0,n);save();
  const t0=T;await new Promise(r=>{over=()=>{g.fillStyle='rgba(20,10,34,.62)';g.fillRect(-OX,0,W,H);const y=Math.max(20,H/2-150);panel(24,y,272,270);text(st.name,160,y+30,{a:'center',s:18,c:GOLD});text(q.score.toLocaleString(),160,y+62,{a:'center',s:26});
   s.forEach((a,i)=>{const k=clamp((T-t0-.3-i*.25)*4,0,1),yy=y+96+i*30;star(54,yy-5,11*(a[0]?.4+.6*k:1),a[0]&&k>0);text(a[1],76,yy,{s:13.5,w:700,c:a[0]?CREAM:'#a99cc8',b:0})});
   text(`Perfect ${ac2}%`,48,y+200,{s:12.5,b:0});text(`Biggest circle ${q.big}`,48,y+220,{s:12.5,b:0});text(`Best combo ${q.maxc}`,176,y+200,{s:12.5,b:0});text(`${q.n} beats`,176,y+220,{s:12.5,b:0});if(T-t0>1)text('Tap to go on',160,y+252,{a:'center',s:12,c:GOLD,b:0});liveBanner(y+282)};
   on.dir=()=>{};on.act=on.tap=(x,y)=>{if(T-t0>.9){if(y!==undefined&&liveHit(x,y,Math.max(20,H/2-150)+282)){openLive();return}clearIn();over=null;S.ok();r()}}})}
function star(x,y,r,f){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.48:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fillStyle=f?GOLD:'#4a3a60';g.fill();g.strokeStyle=INK;g.lineWidth=1.5;g.stroke()}
async function pickUp(ups,no){const c=Object.keys(UP).filter(k=>!(no||[]).includes(k)&&ups.filter(u=>u===k).length<UP[k].max).sort(()=>Math.random()-.5).slice(0,3);if(!c.length)return null;const k=await menu('Pick a new move',c.map(k=>({t:UP[k].n,d:UP[k].d,r:ups.includes(k)?'x2':''})));return c[k]}
/* ---- 物語 ---- 曲の割り当て */
const MU={hill:'work',work:'work',sad:'lull',port:'port',smile:'port',lake:'lull',raid:'night',arm:'night',fall:'lull',fix:'lull',wed:'port',end:'lull'};
const mu=k=>story(MU[k]),mu2=k=>story(k); /* 第1部はオリジナル曲、第2部はバンドの曲 */
const petals=Array.from({length:16},()=>[rnd(0,320),rnd(0,170),rnd(10,24),rnd(0,6)]);
const fxP=(y,h)=>{for(const p of petals){p[1]=(p[1]+p[2]*dt)%h;p[0]=(p[0]+Math.sin(T+p[3])*.3+320)%320;g.fillStyle='#ffc3d6';g.fillRect(p[0],y+p[1],3,2)}};
const BEFORE=[
async()=>{mu('hill');cut();show('s_crash',{crop:[28,136]});await say('Grandpa',"A spaceship fell in my garden!\nAnd look at you, little robot. So sad.");mu('work');show('s_teach');await say('Steve',"Was I made to fight?");await say('Grandpa',"Who knows? But those feet...\nThose feet were made to dance!\nCome. Let me show you the circle.")},
async()=>{mu('sad');show('s_clock',{crop:[28,136]});await say('',"That winter, Grandpa fell asleep,\nand he did not wake up.");await say('Steve',"He always said, \"No one can make\na circle alone.\"\nSo I will go and find my friends.");mu('port');show('bg_port',{cast:[['hime',200,125],['steve',90,130],['red',250,132,0,1]]});await say('Young Man',"Her? She ran away from the castle.\nShe never smiles.");await say('Steve',"Then let's make some noise!")},
async()=>{mu('smile');cut();show('s_laugh3',{fx:fxP});await say('Princess',"Ha ha ha! Oh my!\nWhat are your feet doing?");await say('Princess',"Will you teach me? Please?");mu('raid');show('bg_port',{cast:[['steve',110,128,2],['hime',150,126],['guard',235,122,0,1],['guard',270,130,0,1]]});await say('Guard',"Princess, it is time to go home.\nOut of the way, you pile of junk!");await say('Steve',"They look sad, too.\nI know what to do.")},
async()=>{mu('lake');cut();show('s_lake1',{crop:[28,136]});await say('Princess',"They told me who to marry.\nSo I ran away.");await say('Princess',"But today, even the guards danced!\nI never saw them smile before.");await say('Steve',"Then tonight, let's make\nthe biggest circle ever!")},
async()=>{mu('raid');S.boom();shake=8;cut('#ff8a4a');show('bg_fest',{cast:[['steve',140,130],['hime',180,128],['red',60,126],['brown',250,126]]});await say('Young Man',"It's the King's airship!\nRun! Everybody, run!");await say('Princess',"To the bridge! Steve, you go first.\nIf we stay in line,\nno one gets left behind.")},
async()=>{mu('fall');show('bg_evac',{cast:[['steve',120,130],['hime',160,128],['red',200,130]]});await say('Princess',"We are all safe. But look!\nThe soldiers are going up the hill.\nThey want your ship!");await say('Steve',"That's Grandpa's house.\nI have to go!")},
async()=>{mu('arm');cut();show('s_hangar');await say('Ship',"Battle suit IRONHEART is ready.\nShall we destroy the enemy?");await say('Steve',"...");show('s_refuse');await say('Steve',"No. But they will never stop looking.\nSo I will go to them.")},
null];
async function finale(){ /* 決戦前の選択で結末が変わる */
  mu('arm');cut();show('bg_battle',{cast:[['steve',90,128]],fx:(y,h)=>chr('knight',10,238,y+154)});await say('Iron Knight',"Stop right there, robot.\nYou are a weapon. Just like me.");await say('Ship',"IRONHEART is ready.\nOne shot, and he will be gone.");skipAll=false;
  const k=await menu('What will you do?',[{t:"Use the weapon",d:"Save them all, but maybe never come back"},{t:"I will dance",d:"Make a circle around the Iron Knight"}],{i:1});
  if(k===0){cut('#fff',.8);shake=14;S.boom();show('s_launch');mu('arm');await say('Steve',"I'm sorry, Grandpa.\nI have to keep them safe.");S.boom(1.3);cut('#fff',.5);shake=16;await sleep(1400);mu('fix');show('s_repair');await say('Princess',"A new gear here. Wind the spring...\nPlease, Steve. Open your eyes.");await say('Princess',"I just wanted one more dance.");mu('end');cut('#fff6df',.6);show('s_plaque',{crop:[0,128]});await say('',"The town made a statue of him.\nUnder the bronze, one small gear\nwas still turning.");await say('',"Ending: The Dancing Statue\nMaybe there was another way...");store.ends.a=1;save();await unlocked();return'a'}
  const q=await play(STAGES[7],store.ups);if(!q)return null;skipAll=false;
  mu('fall');cut('#fff',1);show('s_hatch');await say('',"Inside the iron,\nthere was only a boy.");await say('Soldier',"I wanted someone to stop me.\nFor so long.");await say('Steve',"Stop? Oh no.\nThe next song is yours!");
  mu('wed');cut('#fff6df',.8);show('s_circle',{fx:fxP});await say('',"One year later, the town still dances.\nEvery night. All together.");show('bg_port',{fx:fxP,cast:[['hime',140,130],['steve',184,132,1],['guard',50,112,-1],['chaser',96,108,-1],['red',236,110,-1],['brown',280,114,-1]]});await say('Princess',"Steve? What do you think\nyou were made for?");await say('Steve',"Look at these feet!\nThey were made to dance!");mu('end');show('s_circle',{fx:fxP});await say('',"Ending: The Endless Circle\n...but the circle has an aftermath.");store.ends.b=1;save();await unlocked();return'b'}
async function unlocked(){skipAll=false;if(store.seen2)return;store.seen2=1;save();await card('New story','Aftermaths','A new story is open on the title screen')}
async function campaign(from){for(let i=from;i<8;i++){store.ch=i;save();skipAll=false;if(i===7){const e=await finale();if(e){store.ch=8;save()}return}await BEFORE[i]();over=null;const q=await play(STAGES[i],store.ups);if(!q)return;if(i<7){mu('port');scene=()=>backdrop(STAGES[i].bg,STAGES[i].floor);const u=await pickUp(store.ups);if(u){store.ups.push(u);save()}}}}
/* ---- 設定：拍に合わせてたたくだけで音ずれを測る ---- */
async function calib(){storyStop();const sv=store.off;store.off=0;onLeave=()=>{store.off=sv;save()};scene=()=>backdrop('bg_work',FL.wood);await new Promise(r=>{const e=[];Clock.start('port',100);let l=-9;const hit=()=>{const b=Clock.beat(),n=Math.round(b);if(b<2)return;e.push((b-n)*Clock.spb*1000);l=T;S.ui();if(e.length>=12){e.sort((a,b)=>a-b);store.off=clamp(Math.round(e.slice(3,9).reduce((a,b)=>a+b)/6),-150,300);save();clearIn();setTimeout(r,500)}};
  over=()=>{text('Fix the Timing',160,H*.25,{a:'center',s:20,c:GOLD});text('Tap the screen to the beat you hear',160,H*.25+30,{a:'center',s:13});const k=Math.max(0,1-(T-l)*5);g.beginPath();g.arc(160,H*.5,46+k*10,0,7);g.fillStyle=k?GOLD:'#372a5e';g.fill();g.strokeStyle=CREAM;g.lineWidth=3;g.stroke();text(`${e.length} / 12`,160,H*.5+7,{a:'center',s:20,c:k?INK:CREAM,b:0})};on.act=on.tap=hit;on.dir=()=>hit();on.esc=()=>{store.off=sv;clearIn();r()}});Clock.stop();over=null;onLeave=null}
const open2=()=>!!(store.ends.a||store.ends.b);
const setLang=l=>{store.lang=l;store.langSet=1;save();document.documentElement.lang=l};
async function title(){for(;;){skipAll=false;G=null;pic=null;story('title');const low=t=>Math.max(H-t-12,100),low0=(FULL_SONGS?6:5)*46+12;
  scene=()=>{const p=W<=330,q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#1f7ccf');q.addColorStop(.55,'#6fc0ea');q.addColorStop(1,'#243a78');g.fillStyle=q;g.fillRect(-OX,0,W,H);
   const i=im.s_title2;if(p){const k=Math.max(320/215,(H-30)/386),dy=-46;g.drawImage(i,160-107.5*k,dy,215*k,386*k);const a=g.createLinearGradient(0,H-low0-130,0,H-low0+70);a.addColorStop(0,'#2a1f5200');a.addColorStop(.62,'#2a1f52b0');a.addColorStop(1,'#2a1f52');g.fillStyle=a;g.fillRect(0,H-low0-130,320,low0+130)}
   else{const k=H/250,w=215*k;g.fillStyle='#4aa3df';g.fillRect(-OX,0,W,H);g.drawImage(i,0,42,215,250,W-OX-w,0,w,H);const a=g.createLinearGradient(W-OX-w,0,W-OX-w+130,0);a.addColorStop(0,'#4aa3df');a.addColorStop(1,'#4aa3df00');g.fillStyle=a;g.fillRect(W-OX-w-1,0,132,H)}
   const ly=p?H-low0-74:84;text('Steve',160,ly+18,{a:'center',s:58,c:GOLD,b:13,raw:1});text('vs the traditional dance',160,ly+46,{a:'center',s:21})};
  const tot=Object.values(store.stars).reduce((a,b)=>a+b,0);
  const it=[{t:store.ch>0&&store.ch<8?`Steve's Story: Chapter ${store.ch+1}`:"Steve's Story"},{t:!open2()?'???  (finish Steve\'s Story)':store.ch2>0&&store.ch2<5?`Aftermaths: Chapter ${store.ch2+1}`:'Aftermaths',off:!open2()},{t:'Chapters',off:!Object.keys(store.stars).length},{t:store.best?`Dance All Night (${store.best.toLocaleString()})`:'Dance All Night'},...(FULL_SONGS?[{t:'Listening Room'}]:[]),{t:'Settings'}];
  atTop=true;const k=await menu('',it,{clear:1,h:38,i:open2()&&store.ch>=8&&store.ch2<5?1:0,y:low,tap:(x,y)=>{if(!liveHit(x,y,6))return false;openLive();return true},draw:()=>{liveBanner(6);if(tot){star(262,60,8,1);text(`${tot} / 39`,274,64,{s:12})}}});
  atTop=false;
  if(k===0){if(store.ch>=8||store.ch===0){store.ch=0;if(!open2())store.ups=[];save();const e=await menu('How hard?',[{t:'Easy',d:'More time, more hearts, longer light'},{t:'Normal',d:'The best way to play'}],{i:1});store.easy=e===0?1:0;save()}await campaign(store.ch);if(store.ch>=8)await liveCard()}
  else if(k===1){await campaign2(store.ch2>=5?0:store.ch2);if(store.ch2>=5)await liveCard()}
  else if(k===2)await chapters();
  else if(k===3){await play(ENDLESS,[])}
  else if(k===4&&FULL_SONGS){stat('game-listen');await listen()}
  else for(;;){const s=await menu('Settings',[{t:'Fix the timing',d:`Now ${store.off} ms. Do this with earphones`},{t:'How hard?',d:store.easy?'Now: Easy':'Now: Normal'},{t:'Beat guide',d:store.tick===0?'Now: Off':'Now: On (a soft click on every beat)'},{t:'How to play',d:'The rules'},{t:'Music',d:'Aftermaths of the perfect horizontal...'},{t:'Back',d:''}]);if(s===0){const p=scene;await calib();scene=p;story('title')}else if(s===1){store.easy=store.easy?0:1;save()}else if(s===2){store.tick=store.tick===0?1:0;save()}else if(s===4)await menu('',[{t:'Back'}],{y:()=>H/2+100,draw:()=>{panel(14,H/2-110,292,196);text('Music in Aftermaths and the Listening Room',160,H/2-84,{a:'center',s:12,c:GOLD,b:0});text('Aftermaths of the perfect',160,H/2-60,{a:'center',s:14,b:0});text('horizontal urban development',160,H/2-42,{a:'center',s:14,b:0});['Prayer Change','Babies in the market','Friendship never die','Zoo bar','Killimanjaro Backbreaker'].forEach((l,i)=>text(l,160,H/2-14+i*20,{a:'center',s:12.5,b:0,w:600}))}});else if(s===3)await menu('',[{t:'Got it!'}],{y:()=>H/2+110,draw:()=>{panel(14,H/2-120,292,210);['Move one tile on every beat','Step on your own light to close a circle','People inside smile and join your line','Bigger circles give more points','A longer line leaves a longer light','Guards and red tiles break your line','When the ring is full, BIG POSE!'].forEach((l,i)=>text(l,30,H/2-90+i*26,{s:13.5,b:0,w:700}))}});else break}}}
async function chapters(){let L=STAGES,part=0;if(open2()){const p=await menu('Chapters',[{t:"Steve's Story"},{t:'Aftermaths'},{t:'Back'}]);if(p===2)return;if(p===1){L=STAGES2;part=1}}
  const mx=Math.max(part?store.ch2:store.ch,...L.map((s,i)=>store.stars[s.id]?i+1:0));const it=L.map((s,i)=>({t:i<=mx?`${i+1}  ${s.name}  ${'★'.repeat(store.stars[s.id]||0)}`:`${i+1}  ???`,off:i>mx||(i===7&&!store.stars.boss)}));it.push({t:'Back'});const k=await menu(part?'Aftermaths':"Steve's Story",it,{h:Math.min(40,(H-70)/9-8)});if(k===L.length)return;await play(L[k],store.ups);story('title');G=null}
(async()=>{fit();let ready=false;scene=()=>{g.fillStyle='#243a78';g.fillRect(-OX,0,W,H);text('Steve',160,H*.36+18,{a:'center',s:58,c:GOLD,b:13,raw:1});text('vs the traditional dance',160,H*.36+46,{a:'center',s:21});if(!ready){rr(90,H*.6,140,10,5,'#1a1030');rr(91,H*.6+1,Math.max(8,138*loaded/NAMES.length),8,4,GOLD)}else if(T%1.2<.85)text('Tap to start',160,H*.62,{a:'center',s:16})};
  requestAnimationFrame(frame);document.documentElement.lang=store.lang;loadLive();await loadAll();makeGray();ready=true;await new Promise(r=>{on.dir=on.act=on.tap=()=>r()});clearIn();stat('game-start');initAudio();S.ok();await title()})();
