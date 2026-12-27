"use strict";
/* ===== 画面・入力・盤面のルール ===== */
const cv=document.getElementById('c'),g=cv.getContext('2d');
const FONT='"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP","Yu Gothic",Meiryo,sans-serif';
const INK='#221630',CREAM='#fff6df',GOLD='#ffcc5c',ROSE='#ff6f7d',TEAL='#5ff0dc';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),ri=n=>Math.random()*n|0,pick=a=>a[ri(a.length)];
/* メニューへ戻ると epoch が進み、途中だった物語の続きは動かなくなる */
let epoch=0,atTop=true,onLeave=null;
const sleep=ms=>{const e=epoch;return new Promise(r=>setTimeout(()=>{if(e===epoch)r()},ms/(window.__fast||1)))};
let store={ch:0,ups:[],stars:{},best:0,off:0,tick:1,easy:0,ends:{},ch2:0,lang:'en'};
try{Object.assign(store,JSON.parse(localStorage.getItem('steve-ring')||'{}'))}catch(e){}
/* ボタンで選ぶまでは、端末の言語に合わせる */
if(!store.langSet&&store.lang!=='ja')store.lang=/^ja/i.test(navigator.language||'')?'ja':'en';
const save=()=>{try{localStorage.setItem('steve-ring',JSON.stringify(store))}catch(e){}};
const im={},NAMES=['cast2','bg_work','bg_port','bg_fest','bg_evac','bg_hill','bg_battle','c_flat','c_market','c_chapel','c_bar','c_mount','c_tower','s_title2','s_teach','s_laugh3','s_hangar','s_launch','s_repair','s_plaque','s_lake1','s_clock','s_crash','s_hatch','s_refuse','s_circle','s_wake','s_summit','s_letters','s_onehill','f_wood','f_stone','f_nstone','f_metal','f_grass','f_lines','f_chapel','f_bar','f_rockf','f_tile'];
let loaded=0;const loadAll=()=>Promise.all(NAMES.map(k=>new Promise(r=>{const i=new Image;i.onload=i.onerror=()=>{loaded++;r()};i.src=`assets/${k}.webp`;im[k]=i})));
/* 絵は横幅320の座標で扱う。元画像の大きさが違っても同じ書き方で描ける */
const gimg=(i,sx,sy,sw,sh,dx,dy,dw,dh)=>{if(!i||!i.width)return;const k=i.width/320;g.drawImage(i,sx*k,sy*k,sw*k,Math.min(sh*k,i.height-sy*k),dx,dy,dw,dh*Math.min(1,(i.height-sy*k)/(sh*k)))};
/* --- 画面 --- 論理幅320を中央に置き、横長では左右へ背景が広がる */
/* BAR: いちばん上に常に出しておくボタンの帯。ほかの画面はその下を y=0 として描く */
const BAR=32;let SC=1,W=320,H=600,OX=0,BY=110;const BX=4;let PAD=null;
/* 盤面の大きさ。広い盤面（BIG=2）では、同じ場所にマスを縦横2倍しきつめる。BZ は盤面での人の大きさ、CZ は今描いている倍率 */
let CO=8,RO=9,TW=39,TH=35,BIG=1,BZ=1,CZ=1;
const setBoard=k=>{BIG=k;CO=8*k;RO=9*k;TW=39/k;TH=35/k;BZ=k>1?.64:1};
function fit(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3);cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);
  const as=r.width/r.height;if(as<.74){W=320;H=320/as}else{H=436+BAR;W=H*as}SC=cv.width/W;H-=BAR;OX=(W-320)/2;
  BY=clamp(H-315-158,100,150);const room=H-(BY+315);PAD=room>=112?{x:92,y:BY+315+room/2,r:Math.min(66,room/2-8),ax:250}:OX>110?{x:-OX/2-4,y:H*.62,r:Math.min(74,OX/2-12),ax:320+OX/2+4}:null}
addEventListener('resize',fit);new ResizeObserver(fit).observe(cv);
let T=0,dt=0,last=0,scene=()=>{},over=null,shake=0,flash=null,zoom=0;
const parts=[],pops=[];
function burst(x,y,n,cols,sp=90){for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(.3,1)*sp;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,l:rnd(.4,1),c:pick(cols),s:rnd(1.5,3.5),r:rnd(0,6)})}if(parts.length>400)parts.splice(0,parts.length-400)}
const PETAL=['#ffd1dc','#ffcc5c','#fff6df','#5ff0dc','#ff8f9d'];
const pop=(s,x,y,o={})=>pops.push({s,x,y,t:T,...o});
function text(s,x,y,o={}){if(!o.raw)s=tr(s);const z=o.s||12;g.font=`${o.w||800} ${z}px ${FONT}`;g.textAlign=o.a||'left';g.textBaseline='alphabetic';if(o.b!==0){g.lineWidth=o.b||z*.28;g.lineJoin='round';g.strokeStyle=o.bc||INK;g.strokeText(s,x,y)}g.fillStyle=o.c||CREAM;g.fillText(s,x,y)}
function rr(x,y,w,h,r,f,st,lw=1.5){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(st){g.strokeStyle=st;g.lineWidth=lw;g.stroke()}}
function panel(x,y,w,h){rr(x-2,y,w+4,h+4,9,'rgba(20,10,34,.55)');rr(x,y,w,h,8,'#2c2350','#ffcc5c',1.6);rr(x+3,y+3,w-6,h-6,6,null,'rgba(255,204,92,.28)',1)}
function frame(ms){requestAnimationFrame(frame);dt=Math.min(.05,(ms-last)/1000);last=ms;T+=dt;
  g.setTransform(SC,0,0,SC,0,0);g.imageSmoothingEnabled=false;g.fillStyle='#1a1030';g.fillRect(0,0,W,H+BAR);g.save();g.translate(OX,BAR);
  if(shake>.1){shake*=Math.pow(.001,dt);g.translate(rnd(-shake,shake),rnd(-shake,shake))}
  if(zoom>.001){zoom*=Math.pow(.004,dt);g.translate(160,H/2);g.scale(1+zoom,1+zoom);g.translate(-160,-H/2)}
  scene();
  for(let i=parts.length;i--;){const p=parts[i];p.l-=dt;if(p.l<=0){parts.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=130*dt;p.vx*=.985;g.fillStyle=p.c;g.save();g.translate(p.x,p.y);g.rotate(p.r+T*4);g.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66);g.restore()}
  for(let i=pops.length;i--;){const p=pops[i],k=(T-p.t)/(p.d||.9);if(k>1){pops.splice(i,1);continue}g.globalAlpha=k>.7?(1-k)/.3:1;text(p.s,p.x,p.y-20*(1-Math.pow(1-k,3)),{a:'center',s:(p.z||13)*(k<.12?.6+k*4:1),c:p.c||GOLD});g.globalAlpha=1}
  over&&over();g.restore();
  if(flash){flash.a-=dt*flash.v;if(flash.a<=0)flash=null;else{g.globalAlpha=Math.min(1,flash.a);g.fillStyle=flash.c;g.fillRect(0,0,W,H+BAR);g.globalAlpha=1}}drawBar()}
let barOn=null;
function drawBar(){g.fillStyle='#1a1030';g.fillRect(0,0,W,BAR);g.fillStyle='rgba(255,204,92,.35)';g.fillRect(0,BAR-1,W,1);const B=(x,w,on)=>rr(x,4,w,BAR-9,9,on?GOLD:'#372a5e',on?CREAM:'#7a68ad',1.2);
  const a=barOn==='menu',b=barOn==='lang';g.globalAlpha=atTop?.45:1;B(6,96,a);g.fillStyle=a?INK:CREAM;for(let i=0;i<3;i++)g.fillRect(16,10.5+i*4.2,11,2);text('Menu',62,19.8,{a:'center',s:12,b:0,c:a?INK:CREAM});g.globalAlpha=1;B(W-102,96,b);text(isJa()?'English':'日本語',W-54,19.8,{a:'center',s:12,b:0,raw:1,c:b?INK:CREAM})}
const barHit=(x,y)=>y>=0?null:x+OX<112?'menu':x+OX>W-112?'lang':'none';
const cut=(c='#fff6df',v=2)=>{flash={a:1.1,c,v}};
/* --- 入力 --- on.dir(d) on.act() on.tap(x,y) --- */
const on={dir:null,act:null,tap:null};const DIR={L:[-1,0],R:[1,0],U:[0,-1],D:[0,1]};
const ptr=new Map;let padHit={L:0,R:0,U:0,D:0,A:0};
const wake=()=>{if(ac&&ac.state!=='running'&&(!paused||teaching))ac.resume()};
const loc=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W-OX,(e.clientY-r.top)/r.height*(H+BAR)-BAR]};
cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.focus({preventScroll:true});wake();try{cv.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=loc(e);if(y<0){barOn=barHit(x,y);return}
  if(PAD&&on.dir&&!on.tap){const dx=x-PAD.x,dy=y-PAD.y,R=PAD.r*1.3;if(Math.abs(dx)<R&&Math.abs(dy)<R){const d=Math.abs(dx)>Math.abs(dy)?dx<0?'L':'R':dy<0?'U':'D';padHit[d]=T;on.dir(d,0);return}
    if(Math.hypot(x-PAD.ax,y-PAD.y)<PAD.r*.95){padHit.A=T;on.act&&on.act();return}}
  ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now(),n:0,lx:x,ly:y})});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p||!on.dir)return;const dx=e.clientX-p.x,dy=e.clientY-p.y,m=Math.max(Math.abs(dx),Math.abs(dy)),d=Math.abs(dx)>Math.abs(dy)?dx<0?'L':'R':dy<0?'U':'D';
  if(m>(p.n?(d===p.d?46:24):14)){p.x=e.clientX;p.y=e.clientY;p.n++;p.d=d;on.dir(d,.02)}});
const up=e=>{const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(!p||p.n||e.type==='pointercancel')return;if(on.tap)on.tap(p.lx,p.ly);else if(on.act)on.act(p.lx,p.ly)};
cv.addEventListener('pointerup',e=>{if(!barOn)return;const h=barHit(...loc(e)),b=barOn;barOn=null;if(h!==b)return;if(b==='lang'){setLang(isJa()?'en':'ja');S.ui()}else if(b==='menu')goMenu()});cv.addEventListener('pointercancel',()=>{barOn=null});
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
for(const n of['touchstart','touchmove','contextmenu','gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
const KEY={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',a:'L',d:'R',w:'U',s:'D'};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const d=KEY[e.key];if(d){e.preventDefault();if(!e.repeat){wake();padHit[d]=T;on.dir&&on.dir(d,0)}}else if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat){wake();padHit.A=T;on.act&&on.act()}}else if(e.key==='Escape')on.esc&&on.esc()});
/* teaching: 拍子のレッスン中。本編は止まっているが、音は鳴っている */
let paused=false,teaching=false;document.addEventListener('visibilitychange',()=>{if(ac&&document.hidden){if(G&&!G.over&&!paused)pauseGame();else ac.suspend()}else if(ac&&(!paused||teaching))ac.resume()});
/* --- キャラ --- */
const CIV=['green','brown','blue','plum'];
/* 姿勢番号 → コマ番号。0 立つ、1〜4 踊り。10以上は「10＋コマ番号」でそのまま指定 */
const POSE={steve:[0,1,2,3,4],planner:[0,4,5,3,4],pal:[0,2,3,4,5],babyg:[0,3,0,3,0],babyo:[0,3,0,3,0],babyb:[0,3,0,3,0],rabbit:[0,2,3,4,2],bear:[0,2,3,4,2],bird:[0,2,3,4,1]},POSE0=[0,2,3,4,5];
const tall=n=>SPR[n][0][3]*SPR[n][0][5]*CZ;
function chr(n,p,x,y,o={}){const A=SPR[n];let i=p>=10?p-10:(POSE[n]||POSE0)[p]||0;if(n==='candle')i=p?1+((T*5+x|0)&1):0;const[sx,sy,w,h,up,k0]=A[Math.min(i,A.length-1)],k=k0*(o.z||1)*CZ,q=o.sq||0;
  if(!o.ns){const r=(n==='knight'?42:n==='bear'?16:n[0]==='b'&&n[1]==='a'&&n[2]==='b'?11:12)*CZ;g.fillStyle='rgba(24,10,34,.34)';g.beginPath();g.ellipse(x,y-1,r,r*.32,0,0,7);g.fill()}
  if(n==='candle'&&p){g.fillStyle='rgba(255,204,92,.26)';g.beginPath();g.arc(x,y-30,20+Math.sin(T*8+x)*2,0,7);g.fill()}
  g.save();g.translate(x+(o.hit?rnd(-3,3):0),y-(o.jy||0));g.scale((o.flip?-1:1)*(1+q),1-q);if(o.al!=null)g.globalAlpha=o.al;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(o.gray&&!(n==='candle'&&p)?im.castG:im.cast2,sx*SPZ,sy*SPZ,w*SPZ,h*SPZ,-w*k/2,-(h+up)*k,w*k,h*k);g.restore()}
function makeGray(){const c=document.createElement('canvas');c.width=im.cast2.width;c.height=im.cast2.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im.cast2,0,0);try{const d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4)if(a[i+3]){const m=a[i]*.35+a[i+1]*.5+a[i+2]*.15;a[i]=a[i+1]=m*.88+18;a[i+2]=m*.88+25}x.putImageData(d,0,0)}catch(e){}im.castG=c}
/* 床：タイル画像を並べて1枚にしておく */
const flC={};function floorOf(k){if(flC[k])return flC[k];const c=document.createElement('canvas'),z=2;c.width=CO*TW*z;c.height=RO*TH*z;const x=c.getContext('2d'),i=im['f_'+k];if(!i||!i.width)return null;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';const w=i.width*.62*z,h=i.height*.62*z;for(let a=0;a<c.height;a+=h)for(let b=0;b<c.width;b+=w)x.drawImage(i,b,a,w,h);if(k==='metal'||k==='nstone'){x.fillStyle=k==='metal'?'rgba(150,150,190,.34)':'rgba(150,160,220,.24)';x.fillRect(0,0,c.width,c.height)}return flC[k]=c}
/* ===== 盤面 ===== */
const cx=x=>BX+x*TW+TW/2,cy=y=>BY+y*TH+TH*.8,ck=(x,y)=>y*CO+x,inb=(x,y)=>x>=0&&y>=0&&x<CO&&y<RO;
let G=null;
const UP={ /* 章のあとに1つ選ぶ技 */
 long:{n:'Long Trail',d:'Your light trail is 2 tiles longer',max:3},time:{n:'Perfect Rhythm',d:'More time to hit each beat',max:2},heart:{n:'Big Heart',d:'One more heart',max:2},
 quick:{n:'Show-Off',d:'Big Pose fills 25% faster',max:2},wide:{n:'Bigger Pose',d:'Big Pose reaches farther',max:1},hold:{n:'Hold My Hand',d:'Lose only 2 friends when hit',max:1},gift:{n:'Flower Gift',d:'Circle 3 or more to heal a heart',max:1},pal:{n:'Old Friends',d:'Start with 2 friends in line',max:2}};
const has=k=>(G?G.ups:store.ups).filter(u=>u===k).length;
class Game{
 constructor(st,ups){setBoard(1);Object.assign(this,{st,ups,over:false,n:-1,res:-1,inN:-99,hearts:3+ups.filter(u=>u==='heart').length+(store.easy?2:0),score:0,combo:0,maxc:0,perf:0,good:0,off:0,gauge:0,inv:0,ents:[],fol:[],trail:[],marks:[],fx:[],hurt:0,cap:0,banked:0,big:0,wave:1,log:'',hint:null,obst:new Set((st.obst||[]).map(a=>ck(...a))),steps:0,face:1,pose:0,ringT:-9,startB:0,stun:0,late:0,lt:-9});
  this.maxH=this.hearts;const[x,y]=st.at||[3,6];this.p={x,y,dx:cx(x),dy:cy(y),hop:0};this.trail=[[x,y]];
  for(let i=0;i<ups.filter(u=>u==='pal').length*2;i++)this.join({k:CIV[i%4],x,y,dx:cx(x),dy:cy(y)});
 }
 get base(){return 10+(BIG-1)*6+has('long')*2+(store.easy?2:0)} get need(){return this.st.streak||Math.round(32*(1-.25*has('quick')))}
 win(){return Math.min(.15,Clock.spb*.31)+has('time')*.025+(store.easy?.035:0)}
 /* streak のあるステージでは「ぴったり」を続けた回数だけがゲージになる。満タンになれば、使うまで消えない */
 charge(v){if(!this.st.streak)this.gauge=Math.min(this.need,this.gauge+v)}
 chain(p){if(this.st.streak&&this.gauge<this.need)this.gauge=p?this.gauge+1:0}
 mult(){return Math.min(4,1+(this.combo/12|0))}
 at(x,y){return this.ents.find(e=>e.x===x&&e.y===y&&!e.gone)}
 boss(){return this.bs}
 onBoss(x,y){const b=this.bs;return b&&!b.down&&x>=b.x&&x<b.x+2&&y>=b.y&&y<b.y+2}
 wall(x,y){return!inb(x,y)||this.obst.has(ck(x,y))||this.onBoss(x,y)}
 solid(x,y){return this.wall(x,y)||!!this.at(x,y)}
 /* 画面が1段ずつ下がる（登山） */
 scroll(){this.sc=(this.sc||0)+1;if(this.crat)for(const c of this.crat)c.y++;const dn=(o)=>{o.y++};for(const e of this.ents){dn(e);if(e.nx)e.nx=[e.nx[0],e.nx[1]+1];if(e.oy!=null)e.oy++}this.ents=this.ents.filter(e=>e.y<RO);this.p.y++;this.trail=this.trail.map(t=>[t[0],t[1]+1]);const k=this.trail.findIndex(t=>t[1]>=RO);if(k>0)this.trail.length=k;for(const m of this.marks)m.cells=m.cells.map(c=>[c[0],c[1]+1]).filter(c=>c[1]<RO);
  const ob=new Set;for(const o of this.obst){const y=(o/CO|0)+1;if(y<RO)ob.add(ck(o%CO,y))}this.obst=ob;for(let i=0;i<2;i++){const x=ri(CO);if(Math.random()<.55&&!this.at(x,0)&&!this.trail.some(t=>t[0]===x&&t[1]===0))ob.add(ck(x,0))}
  if(this.p.y>=RO){this.dmg();const c=this.near(this.p.x,RO-3)||[this.p.x,RO-3];this.p.x=c[0];this.p.y=c[1];this.trail=[[c[0],c[1]]]}}
 /* 敵ではないが歩きまわる人や動物 */
 stroll(e){const fo=(x,y)=>this.fol.some((f,i)=>{const q=this.pos(i);return q[0]===x&&q[1]===y});const ok=(x,y)=>x>0&&y>0&&x<CO-1&&y<RO-1&&!this.solid(x,y)&&!(x===this.p.x&&y===this.p.y)&&!fo(x,y);const s=e.leap||1;if(e.fly){const c=this.free(2);if(c){burst(e.dx,e.dy-20,5,['#fff6df','#a9b6ff']);[e.x,e.y]=c;e.hop=1.6}return}for(const d of['L','R','U','D'].sort(()=>Math.random()-.5)){const v=DIR[d],x=e.x+v[0]*s,y=e.y+v[1]*s;if(ok(x,y)){e.x=x;e.y=y;e.hop=1+(s-1)*.6;if(v[0])e.f=v[0];return}}}
 /* マスを縦横2倍にする。人も物も、画面の上ではほぼ同じ場所に残る */
 grow(){if(BIG>1)return;const ob=[...this.obst].map(o=>[o%CO,o/CO|0]);setBoard(2);this.obst=new Set(ob.map(([x,y])=>ck(x*2,y*2+1)));this.p.x*=2;this.p.y=this.p.y*2+1;this.trail=[[this.p.x,this.p.y]];this.marks=[];this.boomN=[];this.hits=[];this.fx=[];this.crat=[];for(const e of this.ents){e.x*=2;e.y=e.y*2+1;e.nx=null}this.ents=this.ents.filter(e=>!this.wall(e.x,e.y)&&!(e.x===this.p.x&&e.y===this.p.y))}
 /* 1周8マスで囲める場所か */
 open(x,y){for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(this.wall(x+a,y+b))return false;return true}
 free(far=2){for(let i=0;i<80;i++){const x=1+ri(CO-2),y=1+ri(RO-2);if((i>50||this.open(x,y))&&!this.solid(x,y)&&!this.trail.some(t=>t[0]===x&&t[1]===y)&&Math.abs(x-this.p.x)+Math.abs(y-this.p.y)>=far&&!(this.st.gate&&x===this.st.gate[0]&&y===this.st.gate[1]))return[x,y]}return null}
 add(k,x,y,o={}){if(x==null){const f=this.free(o.far||3);if(!f)return null;[x,y]=f}const e={k,x,y,dx:cx(x),dy:cy(y),born:T,dir:o.dir||pick(['L','R','U','D']),ph:ri(4),...o};this.ents.push(e);return e}
 join(e){e.j=T;this.fol.push(e)}
 pos(i){return this.trail[Math.min(i+1,this.trail.length-1)]}
 /* 入力：拍に合っていれば即座に動く */
 dir(d,lead){if(this.over||this.hold||!Clock.on)return;const b=Clock.beat(lead),n=Math.round(b),er=Clock.err(b,n);if(n<Clock.b1)return;if(n===this.inN)return;this.inN=n;
  Learn.add(er);if(Math.abs(er)>this.win()){this.miss(er);return}
  const[ax,ay]=DIR[d],x=this.p.x+ax,y=this.p.y+ay;if(ax)this.face=ax;this.judge(er);this.pose=1+(n&3);
  if(this.wall(x,y)||this.at(x,y)){const e=this.at(x,y);this.p.bx=ax*9;this.p.by=ay*8;if(e&&!e.foe&&!e.said){e.said=1;pop(e.k==='hime'?'……':pick(['Sigh…','…','Oh well…']),e.dx,e.dy-46,{c:CREAM,z:10})}return}
  this.move(x,y)}
 judge(er){const p=Math.abs(er)<.055+(store.easy?.02:0);this.combo++;this.maxc=Math.max(this.maxc,this.combo);p?this.perf++:this.good++;this.charge(p?1:.5);this.chain(p);this.jd={s:p?'Perfect!':'Good',k:p&&this.st.streak&&this.gauge<this.need?this.gauge:0,p,t:T};S.step(p,this.combo)}
 miss(er){this.off++;this.combo=0;this.chain(false);this.lt=T;this.late=er;this.jd={s:er<0?'Too early':'Too late',bad:1,t:T};S.bad();this.p.bx=3}
 move(x,y){this.steps++;this.p.x=x;this.p.y=y;this.p.hop=1;const k=this.trail.findIndex(t=>t[0]===x&&t[1]===y);let loop=null;if(k>=3)loop=this.trail.slice(0,k+1);
  this.trail.unshift([x,y]);if(this.trail.length>this.base+this.fol.length)this.trail.length=this.base+this.fol.length;
  burst(cx(x),cy(y),2,['#fff6df','#ffcc5c'],25);
  if(loop)this.close(loop);
  const gt=this.st.gate;if(gt&&x===gt[0]&&y===gt[1]&&this.fol.length)this.bank()}
 /* 輪を閉じる：外から塗りつぶして、届かないマスが「輪の中」 */
 close(loop){const w=new Set(loop.map(a=>ck(...a))),seen=new Set,q=[];const ps=(x,y)=>{if(x<-1||y<-1||x>CO||y>RO)return;const k=(y+1)*20+x+1;if(seen.has(k)||(inb(x,y)&&w.has(ck(x,y))))return;seen.add(k);q.push([x,y])};ps(-1,-1);while(q.length){const[x,y]=q.pop();ps(x+1,y);ps(x-1,y);ps(x,y+1);ps(x,y-1)}
  const ins=[];for(let y=0;y<RO;y++)for(let x=0;x<CO;x++)if(!w.has(ck(x,y))&&!seen.has((y+1)*20+x+1))ins.push([x,y]);if(!ins.length)return;
  const isIn=(x,y)=>ins.some(a=>a[0]===x&&a[1]===y);const got=this.ents.filter(e=>isIn(e.x,e.y)&&!(e.fix));let ok=got.filter(e=>!(e.need&&!e.fix&&this.fol.length+got.length-1<e.need));
  for(const e of got)if(!ok.includes(e)){pop(`Bring ${e.need-this.fol.length-got.length+1} more friends`,e.dx,e.dy-44,{c:CREAM,z:11,d:1.5})}
  const sp=this.st.onRing?this.st.onRing(this,isIn):0;const b=this.bs,hitB=b&&!b.down&&[[0,0],[1,0],[0,1],[1,1]].every(a=>isIn(b.x+a[0],b.y+a[1]));
  this.fx.push({k:'ring',cells:[...loop,...ins],t:T,o:loop.length});this.ringT=T;
  if(sp&&!ok.length)S.ring(sp+1);if(ok.length||hitB||sp){this.capture(ok,loop);if(hitB)this.st.bossHit(this)}else this.charge(1)
  this.trail.length=Math.min(this.trail.length,Math.max(this.fol.length+1,2))}
 capture(ok,loop){const n=ok.length;for(const e of ok){this.ents.splice(this.ents.indexOf(e),1);e.foe=false;e.sad=0;this.join(e);burst(e.dx,e.dy-20,12,PETAL)}
  if(!n)return;const pt=100*n*n*this.mult();this.score+=pt;this.cap+=n;this.big=Math.max(this.big,n);this.charge(n*3);zoom=Math.min(.05,.014*n);S.ring(n);if(navigator.vibrate)try{navigator.vibrate(12+n*8)}catch(e){}
  const m=ok.reduce((a,e)=>[a[0]+e.dx/n,a[1]+e.dy/n],[0,0]);pop(n>1?`Circle of ${n}! +${pt}`:`+${pt}`,clamp(m[0],70,250),Math.max(BY+30,m[1]-40),{z:n>2?20:n>1?17:14,d:1.2});
  if(n>=3&&has('gift')&&this.hearts<this.maxH){this.hearts++;pop('Heart back!',160,BY+60,{c:ROSE,z:14})}
  this.st.onCap&&this.st.onCap(this,ok)}
 bank(){const n=this.fol.length,pt=100*n*n;for(const e of this.fol)burst(e.dx,e.dy-20,8,PETAL);this.fol=[];this.banked+=n;this.score+=pt;S.ring(n);pop(`${n} safe!`,220,BY+50,{z:18,d:1.4});this.trail.length=1}
 /* 決めポーズ */
 act(){if(this.over||this.hold||!Clock.on||this.gauge<this.need)return;this.gauge=0;const r=Math.round((2+has('wide'))*(BIG>1?1.6:1));const near=(x,y)=>Math.max(Math.abs(x-this.p.x),Math.abs(y-this.p.y))<=r;
  this.pose=3;this.posT=T;this.stun=this.n+8;this.fx.push({k:'pose',x:cx(this.p.x),y:cy(this.p.y),r:(r+.5)*TW,t:T});cut('#fff6df',5);zoom=.06;S.win();burst(cx(this.p.x),cy(this.p.y)-20,40,PETAL,170);this.marks=[];
  const got=this.ents.filter(e=>near(e.x,e.y)&&!e.fix&&!(e.need&&this.fol.length<e.need));if(got.length){this.capture(got);while(this.trail.length<this.fol.length+1)this.trail.push(this.trail[this.trail.length-1])}
  this.st.onPose&&this.st.onPose(this,near)}
 cutAt(i,why){const lost=this.fol.splice(i);let back=[];if(has('hold')&&lost.length>2)back=lost.splice(0,lost.length-2);this.fol.push(...back);for(const e of lost){const cell=this.near(clamp(Math.round((e.dx-BX-TW/2)/TW),1,CO-2),clamp(Math.round((e.dy-BY-TH*.8)/TH),1,RO-2));if(!cell)continue;[e.x,e.y]=cell;e.j=0;e.born=T;e.said=0;e.foe=0;e.sad=1;e.wake=this.n+16;this.ents.push(e);pop('Whoa!',e.dx,e.dy-42,{c:CREAM,z:10})}
  S.cut();this.trail.length=Math.min(this.trail.length,Math.max(1,this.fol.length+1));this.log='cut'}
 near(x,y){for(let r=0;r<6;r++)for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].map(v=>[x+v[0]*r,y+v[1]*r]))if(a>0&&b>0&&a<CO-1&&b<RO-1&&!this.solid(a,b)&&!(a===this.p.x&&b===this.p.y))return[a,b];return null}
 dmg(){if(this.n<this.inv||this.over)return;this.hearts--;this.hurt++;this.hT=T;this.inv=this.n+6;this.combo=0;shake=7;cut('#ff6f7d',4);S.boom(.7);pop('Ouch!',this.p.dx,this.p.dy-50,{c:ROSE,z:15});this.trail.length=Math.min(this.trail.length,this.fol.length+1);if(navigator.vibrate)try{navigator.vibrate(60)}catch(e){}if(this.hearts<=0)this.end(false)}
 end(ok){if(this.over)return;this.over=true;this.ok=ok;Clock.stop();this.endT=T;ok?S.win():S.cut();const f=this.done;setTimeout(()=>f&&G===this&&f(ok),(ok?1900:1300)/(window.__fast||1))}
 /* 爆風など：cells に wait 拍後に当たる */
 mark(cells,wait,o={}){this.marks.push({cells:cells.filter(c=>inb(...c)),at:this.n+wait,from:this.n,...o})}
 tick(n){this.n=n;const st=this.st;if(n-this.inN>3&&this.combo&&n%2===0)this.combo=Math.max(0,this.combo-4);
  if(this.cap!==this.lc){this.lc=this.cap;this.lcN=n}else if(n-(this.lcN||0)>=36){this.lcN=n;for(const e of this.ents)if(!e.foe&&!e.fix&&!e.need&&!this.st.tutorialFix){const c=this.free(2);if(c){[e.x,e.y]=c;e.hop=1.4}}}
  Clock.layer=this.fol.length;const still=n<this.stun;this.hits=[];
  for(const e of this.ents.slice()){if(e.sad&&e.wake&&n>=e.wake&&(e.k==='guard'||e.k==='chaser')){e.sad=0;e.foe=1}
   if(e.wan&&!e.sad&&!e.foe&&!still&&T-e.born>.5&&(n+e.ph)%e.wan===0)this.stroll(e);
   if(!e.foe||still||T-e.born<.5)continue;const per=e.per||2;if((n+e.ph)%per)continue;const go=e.nx?e.nx:null;
   if(go&&!this.wall(...go)&&!this.at(...go)){e.ox=e.x;e.oy=e.y;[e.x,e.y]=go;e.hop=1;this.hits.push(e);const k=this.trail.findIndex(t=>t[0]===e.x&&t[1]===e.y);if(k>this.fol.length)this.trail.length=k}
   e.nx=this.plan(e)}
  this.boomN=[];for(const m of this.marks.slice())if(n>=m.at){this.marks.splice(this.marks.indexOf(m),1);this.boomN.push(m);this.slam=T;if(m.cells.length<=5)for(const c of m.cells)(this.crat=this.crat||[]).push({x:c[0],y:c[1],t:T});S.boom(m.q||.55);shake=Math.max(shake,m.sh||2.5);for(const c of m.cells)burst(cx(c[0]),cy(c[1])-6,m.cells.length>6?3:7,['#ffcc5c','#ff8a4a','#fff6df'],80)}else if(m.at-n===1)S.warn();
  st.tick&&st.tick(this,n)}
 plan(e){const o=[];if(e.k==='chaser'){const tx=this.p.x-e.x,ty=this.p.y-e.y;const a=Math.abs(tx)>=Math.abs(ty)?[[Math.sign(tx),0],[0,Math.sign(ty)]]:[[0,Math.sign(ty)],[Math.sign(tx),0]];for(const v of a)if((v[0]||v[1])&&!this.wall(e.x+v[0],e.y+v[1])&&!this.at(e.x+v[0],e.y+v[1])){if(v[0])e.f=v[0];return[e.x+v[0],e.y+v[1]]}}
  let v=DIR[e.dir];for(let i=0;i<3;i++){const x=e.x+v[0],y=e.y+v[1];if(!this.wall(x,y)&&!this.at(x,y)){if(v[0])e.f=v[0];return[x,y]}e.dir=i?pick(['L','R','U','D']):{L:'R',R:'L',U:'D',D:'U'}[e.dir];v=DIR[e.dir]}return null}
 /* 当たりは拍の少しあとに確定。遅めの回避も間に合う */
 settle(){for(const e of this.hits||[]){if(!this.ents.includes(e))continue;if(e.x===this.p.x&&e.y===this.p.y){this.dmg();e.x=e.ox;e.y=e.oy;e.nx=null;continue}
   const i=this.fol.findIndex((f,i)=>{const q=this.pos(i);return q[0]===e.x&&q[1]===e.y});if(i>=0)this.cutAt(i)}
  for(const m of this.boomN||[]){if(m.cells.some(c=>c[0]===this.p.x&&c[1]===this.p.y))this.dmg();const i=this.fol.findIndex((f,i)=>{const q=this.pos(i);return m.cells.some(c=>c[0]===q[0]&&c[1]===q[1])});if(i>=0)this.cutAt(i)}
  this.hits=[];this.boomN=[];if(!this.over&&this.st.goal(this))this.end(true)}
 update(){if(this.over||!Clock.on)return;const b=Clock.beat();while(!this.over&&Math.floor(b)>this.n){if(this.n>=0&&this.res<this.n){this.settle();this.res=this.n}if(this.over)break;this.tick(this.n+1)}
  if(!this.over&&this.n>=0&&this.res<this.n&&Clock.err(b,this.n)>this.win()){this.settle();this.res=this.n}}
}
/* ===== 盤面の描画 ===== */
function backdrop(k,floor){const i=im[k],w=Math.max(W,320),s=Math.max(w/320,(BY+6)/118),hh=(BY+10)/s;g.fillStyle=floor[2];g.fillRect(-OX,0,W,H);gimg(i,0,Math.max(0,122-hh),320,hh,160-160*s,0,320*s,BY+10);
  const q=g.createLinearGradient(0,BY-34,0,BY+8);q.addColorStop(0,floor[2]+'00');q.addColorStop(1,floor[2]);g.fillStyle=q;g.fillRect(-OX,BY-34,W,44);const t=g.createLinearGradient(0,0,0,64);t.addColorStop(0,'rgba(20,10,34,.75)');t.addColorStop(1,'rgba(20,10,34,0)');g.fillStyle=t;g.fillRect(-OX,0,W,64)}
const PADC={L:TEAL,R:'#a9b6ff',U:GOLD,D:'#ff8f9d'};
function drawPad(G){if(!PAD)return;const{x,y,r,ax}=PAD;for(const d in DIR){const v=DIR[d],o=T-(padHit[d]||-9)<.12,a=x+v[0]*r*.68,b=y+v[1]*r*.68,z=r*.64;rr(a-z/2,b-z/2+(o?2:0),z,z,z*.26,o?PADC[d]:'#372a5e',PADC[d],1.8);g.save();g.translate(a,b+(o?2:0));g.rotate({R:0,D:Math.PI/2,L:Math.PI,U:-Math.PI/2}[d]);g.strokeStyle=o?INK:PADC[d];g.lineWidth=z*.13;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(-z*.1,-z*.2);g.lineTo(z*.13,0);g.lineTo(-z*.1,z*.2);g.stroke();g.restore()}
  const k=G?G.gauge/G.need:0,f=k>=1,R=r*.66*(f?1+.04*Math.sin(T*9):1);g.beginPath();g.arc(ax,y,R,0,7);g.fillStyle=f?GOLD:'#372a5e';g.fill();g.lineWidth=5;g.strokeStyle='#1a1030';g.stroke();g.beginPath();g.arc(ax,y,R,-Math.PI/2,-Math.PI/2+6.283*k);g.strokeStyle=f?CREAM:GOLD;g.stroke();text('BIG',ax,y-1,{a:'center',s:R*.4,c:f?INK:CREAM,b:0});text('POSE',ax,y+R*.4,{a:'center',s:R*.34,c:f?INK:CREAM,b:0});if(G&&G.st.streak&&!f)text(`${G.gauge} / ${G.need}`,ax,y+R*.75,{a:'center',s:R*.26,c:GOLD,b:0})}
let lastG=null;
function drawGame(){const Q=lastG=G||lastG;if(!Q)return;const st=Q.st,fl=st.floor;Q.update();CZ=BZ;const b=Clock.on?Clock.beat():Q.n+.5,fr=((b%1)+1)%1,pulse=Math.max(0,1-fr*2.4);backdrop(st.bg,fl);
  rr(BX-4,BY-4,CO*TW+8,RO*TH+9,8,INK);const n=Math.max(0,Math.floor(b));
  const fi=st.tex&&floorOf(st.tex),of=((Q.sc||0)%RO)*TH;if(fi){g.drawImage(fi,0,0,CO*TW*2,(RO*TH-of)*2,BX,BY+of,CO*TW,RO*TH-of);if(of)g.drawImage(fi,0,(RO*TH-of)*2,CO*TW*2,of*2,BX,BY,CO*TW,of)}
  for(let y=0;y<RO;y++)for(let x=0;x<CO;x++){const od=(x+y+(Q.sc||0))&1,X=BX+x*TW,Y=BY+y*TH;g.fillStyle=fi?(od?'rgba(20,8,34,.20)':'rgba(255,240,214,.10)'):fl[od];g.fillRect(X,Y,TW,TH);if(od===(n&1)){g.fillStyle=`rgba(255,240,200,${.16*pulse})`;g.fillRect(X,Y,TW,TH)}}
  g.fillStyle='rgba(24,12,36,.38)';for(let x=1;x<CO;x++)g.fillRect(BX+x*TW-1,BY,1,RO*TH);for(let y=1;y<RO;y++)g.fillRect(BX,BY+y*TH-1,CO*TW,1);
  /* 灰色の街：仲間が増えるほど床に色が戻る */
  if(st.gray){const k=1-clamp(st.color(Q),0,1);Q.gk=Q.gk===undefined?k:Q.gk+(k-Q.gk)*Math.min(1,dt*2);g.fillStyle=`rgba(158,157,164,${.74*Q.gk})`;g.fillRect(BX,BY,CO*TW-1,RO*TH-1);g.fillStyle='rgba(60,60,70,.35)';for(let y=1;y<RO;y++)g.fillRect(BX,BY+y*TH-1,CO*TW-1,1)}
  if(st.gate){const[x,y]=st.gate;g.fillStyle=GOLD;g.globalAlpha=.55+.35*pulse;g.fillRect(BX+x*TW,BY+y*TH,TW-1,TH-1);g.globalAlpha=1;text('EXIT',cx(x),cy(y)-6,{a:'center',s:11})}
  /* 砲弾のあと */
  if(Q.crat)for(let i=Q.crat.length;i--;){const c=Q.crat[i],k=(T-c.t)/3;if(k>1){Q.crat.splice(i,1);continue}chr('crater',10,cx(c.x),cy(c.y)+3,{ns:1,al:Math.min(1,(1-k)*2)*.9})}
  /* 足あとの光 */
  Q.trail.forEach((t,i)=>{const k=1-i/(Q.base+Q.fol.length+2),warm=i<=Q.fol.length;g.fillStyle=warm?`rgba(255,204,92,${.3+.3*k})`:`rgba(95,240,220,${.25+.4*k})`;rr(BX+t[0]*TW+3,BY+t[1]*TH+3,TW-7,TH-7,6,g.fillStyle,`rgba(255,246,223,${.25+.5*k})`,1.3)});
  /* 予告 */
  for(const m of Q.marks){const k=clamp((b-m.from)/(m.at-m.from),0,1);for(const c of m.cells){const x=BX+c[0]*TW,y=BY+c[1]*TH;g.fillStyle=`rgba(255,60,80,${.22+.4*k})`;g.fillRect(x,y,TW-1,TH-1);g.strokeStyle='#ff4a5e';g.lineWidth=2;const s=(1-k)*.5;g.strokeRect(x+2+s*TW*.0,y+2,TW-5,TH-5);g.strokeRect(x+TW/2*(k),y+TH/2*(k),(TW-1)*(1-k),(TH-1)*(1-k))}}
  for(const e of Q.ents)if(e.foe&&e.nx&&Q.n>=Q.stun){const nxt=((Q.n+1+e.ph)%(e.per||2))===0;const[x,y]=e.nx;g.strokeStyle=`rgba(255,74,94,${nxt?.95:.4})`;g.lineWidth=nxt?2.4:1.5;g.strokeRect(BX+x*TW+4,BY+y*TH+4,TW-9,TH-9)}
  for(let i=Q.fx.length;i--;){const f=Q.fx[i],k=T-f.t;if(k>.8){Q.fx.splice(i,1);continue}if(f.k==='ring')f.cells.forEach((c,j)=>{const q=k*3-(j/f.cells.length)*.8;if(q>0&&q<1.6){g.fillStyle=`rgba(255,246,223,${.9*(1-q/1.6)})`;g.fillRect(BX+c[0]*TW,BY+c[1]*TH,TW-1,TH-1)}});else{g.strokeStyle=GOLD;g.globalAlpha=1-k/.8;g.lineWidth=9*(1-k);g.beginPath();g.ellipse(f.x,f.y-10,f.r*Math.min(1,k*3),f.r*.9*Math.min(1,k*3),0,0,7);g.stroke();g.globalAlpha=1}}
  /* 拍の輪：足元へ縮んで、ぴったり重なった時が拍 */
  const P=Q.p,sp=1-Math.pow(.000001,dt);const go=(o,x,y)=>{o.dx+=(cx(x)-o.dx)*sp;o.dy+=(cy(y)-o.dy)*sp;o.hop=Math.max(0,(o.hop||0)-dt*5)};go(P,P.x,P.y);P.bx=(P.bx||0)*Math.pow(.0001,dt);P.by=(P.by||0)*Math.pow(.0001,dt);
  if(!Q.over){const k=1-fr;g.lineWidth=2.2;g.strokeStyle=`rgba(255,246,223,${.25+.7*fr})`;g.beginPath();g.ellipse(P.dx,P.dy,(15+26*k)*BZ,(7+13*k)*BZ,0,0,7);g.stroke();g.strokeStyle=pulse>.3?GOLD:'rgba(255,204,92,.6)';g.lineWidth=2;g.beginPath();g.ellipse(P.dx,P.dy,15*BZ,7*BZ,0,0,7);g.stroke()}
  const L=[];Q.fol.forEach((e,i)=>{const q=Q.pos(i);const m=Math.abs(cx(q[0])-e.dx)+Math.abs(cy(q[1])-e.dy)>14;go(e,...q);L.push([e.dy,()=>chr(e.k,1+((Math.max(0,Q.n)+i)&3),e.dx,e.dy,{z:e.z,jy:m?6:pulse*3,sq:pulse*.05,flip:i&1})])});
  for(const e of Q.ents){go(e,e.x,e.y);const a=clamp((T-e.born)*3,0,1),foe=e.foe;const mv=(e.hop||0)>.1&&!e.fix,tp=-tall(e.k)*(e.z||1);const p=e.lit?1:e.plan?(e.hp<=0?15:T-(e.hit||-9)<1?12:Q.marks.length?11:10):e.baby?((Q.n+e.ph)%5<3||mv?11:10):mv?11:0;L.push([e.dy,()=>{chr(e.k,p,e.dx,e.dy,{z:e.z,gray:st.gray&&!foe&&!e.plan,jy:(e.hop||0)*(e.baby?2:7)+(1-a)*20,al:a,hit:T-(e.hit||-9)<.6,sq:foe?pulse*.07:pulse*.025,flip:(e.f||1)<0});if(Q.n<Q.stun&&foe)text('\u266a',e.dx+12,e.dy+tp+2,{s:12,c:TEAL});else if(foe)text('!',e.dx,e.dy+tp-3,{a:'center',s:13,c:ROSE});else if(e.need){rr(e.dx-22,e.dy+tp-18,44,15,7,CREAM);text(`${Math.min(Q.fol.length,e.need)} / ${e.need}`,e.dx,e.dy+tp-7,{a:'center',s:9.5,c:INK,b:0})}else if(!e.fix&&!e.baby&&(Q.n+e.ph)%8<2)text('\u2026',e.dx+9,e.dy+tp+2,{s:11})}])}
  for(const o of Q.obst){const x=o%CO,y=o/CO|0;L.push([cy(y)-1,()=>drawOb(st.ob||'crate',cx(x),cy(y))])}
  if(Q.bs)L.push([cy(Q.bs.y+1),()=>drawBoss(Q,pulse)]);
  const bl=Q.n<Q.inv&&T%.16<.08&&!Q.over;if(!bl)L.push([P.dy+.1,()=>chr('steve',Q.over?(Q.ok?(T*3&1?3:1):21):T-(Q.posT||-9)<.8?19:T-(Q.hT||-9)<.6||T-Q.lt<.22?20:Q.steps?Q.pose:0,P.dx+P.bx,P.dy+P.by,{jy:P.hop*9+(Q.over&&Q.ok?Math.abs(Math.sin(T*7))*8:pulse*2),flip:Q.face<0,sq:pulse*.05})]);
  L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());
  if(Q.jd&&T-Q.jd.t<.4)text(tr(Q.jd.s)+(Q.jd.k?' '+Q.jd.k:''),P.dx,P.dy-60*BZ-(T-Q.jd.t)*12,{raw:1,a:'center',s:10.5,c:Q.jd.bad?ROSE:Q.jd.p?GOLD:CREAM});
  CZ=1;hud(Q);drawPad(Q);
  if(b<Clock.b1&&Clock.on&&!Q.over){const c=Math.ceil(Clock.b1-b);if(c<=4)text(c>3?'':String(c),160,BY+150,{a:'center',s:46,c:GOLD})}
  if(Q.over&&T-Q.endT<(Q.ok?1.9:1.3)){const k=clamp((T-Q.endT)*3,0,1);text(Q.ok?(st.clear||'Everyone is smiling!'):'The music stopped…',160,BY+140,{a:'center',s:(Q.ok?28:22)*(.5+k*.5),c:Q.ok?GOLD:CREAM});if(Q.ok&&Math.random()<.4)burst(rnd(20,300),BY+rnd(0,150),3,PETAL)}}
function drawOb(k,x,y){chr(k,10,x,y)}
function drawBoss(Q,pu){const b=Q.bs;b.dx+=(cx(b.x)+TW/2-b.dx)*.14;b.dy+=(cy(b.y+1)-b.dy)*.14;const x=b.dx,y=b.dy+4;chr('knight',b.down?14:T-b.hit<1.1?13:T-(Q.slam||-9)<.35?12:Q.marks.length&&Q.n>=Q.stun?11:10,x,y,{hit:T-b.hit<.7,sq:pu*.03});
  if(!b.down)for(let i=0;i<b.max;i++){g.fillStyle=i<b.hp?ROSE:'#4a3a60';g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(x-(b.max-1)*7+i*14,y-106,5,0,7);g.fill();g.stroke()}}
function heart(x,y,s,f){g.beginPath();g.moveTo(x,y+s*.9);g.bezierCurveTo(x-s*1.5,y-s*.2,x-s*.7,y-s*1.1,x,y-s*.35);g.bezierCurveTo(x+s*.7,y-s*1.1,x+s*1.5,y-s*.2,x,y+s*.9);g.fillStyle=f?ROSE:'#4a3a60';g.fill();g.strokeStyle=INK;g.lineWidth=1.6;g.stroke()}
/* 拍子の図：横長のマスほど長い拍。いまの拍が光る */
function meterPips(x,y,w,b,h=7){const m=Clock.m,N=m.g.length,k=((Math.floor(b-Clock.b1)%N)+N)%N,u=w/m.len;let i=0,X=x-w/2;for(const p of m.p)for(let j=0;j<p.length;j++,i++){const v=p[j]*u;rr(X+1,y,v-2,h,h/2.4,i===k?GOLD:j?'#372a5e':'#6a4fa8',CREAM,1);X+=v}}
function hud(Q){const st=Q.st;for(let i=0;i<Q.maxH;i++)heart(16+i*17,17,7,i<Q.hearts);text(Q.score.toLocaleString(),282,21,{a:'right',s:15});if(Q.mult()>1)text(`×${Q.mult()}`,282,36,{a:'right',s:12,c:GOLD});
  rr(291,6,24,22,6,'rgba(34,22,48,.7)',CREAM,1.3);g.fillStyle=CREAM;g.fillRect(299,12,3,10);g.fillRect(305,12,3,10);
  const s=st.status(Q);text(s[0],10,BY-14,{s:s[0].length>24?10:13});if(s[1]!=null){const v=clamp(s[1],0,1),x=186,w=124;rr(x,BY-23,w,10,5,'#1a1030',CREAM,1.2);if(v>.02)rr(x+1.5,BY-21.5,(w-3)*v,7,3.5,s[3]||GOLD);if(s[2]&&!(Q.hint&&!Q.over))text(s[2],x+w/2,BY-26,{a:'center',s:9.5})}
  if(!PAD){const k=Q.gauge/Q.need;rr(120,8,80,11,5,'#1a1030',CREAM,1.2);if(k>.03)rr(121.5,9.5,77*k,8,4,k>=1?GOLD:TEAL);text(k>=1?'Tap for BIG POSE!':st.streak?`Perfect ${Q.gauge} / ${Q.need}`:'Big Pose',160,31,{a:'center',s:9.5,c:k>=1?GOLD:CREAM})}
  if(Clock.m!==M44&&Clock.on&&!Q.hint)meterPips(160,BY-47,150,Clock.beat());
  if(Q.hint&&!Q.over){const l=tr(Q.hint).split('\n'),h=l.length*17+12;const y=BY-32-h;rr(16,y,288,h,8,'rgba(34,22,48,.9)',GOLD,1.4);l.forEach((a,i)=>text(a,160,y+19+i*17,{a:'center',s:12.5,b:0}))}}
