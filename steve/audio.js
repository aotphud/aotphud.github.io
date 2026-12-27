"use strict";
/* ===== 音：バンドの曲に合わせた拍の時計と効果音 ===== */
let ac=null,cine,master,band,sfx,noiseBuf;
/* 第1部とエンドレスの曲：このゲームのために書いたオリジナル。列の人数で楽器が増える */
const N2={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=s=>{const m=/^([A-G])(#|b)?(\d)$/.exec(s);return 12*(+m[3]+1)+N2[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)};
const CHD={C:[48,52,55],Am:[45,48,52],F:[41,45,48],G:[43,47,50],Em:[40,43,47],Dm:[38,41,45],D:[38,42,45],Bm:[35,38,42],Bb:[46,50,53],A:[45,49,52],Gm:[43,46,50],E:[40,44,47]};
/* 旋律は8分音符きざみ。「おじいさんのオルゴール」が全編のテーマで、決戦で力強く戻ってくる */
const THEME='E5 . G5 . A5 . G5 E5|D5 . E5 . G5 . . .|C5 . D5 . E5 . A5 G5|E5 . D5 . . . . .|F5 . A5 . C6 . B5 A5|G5 . E5 . C5 . . .|D5 . F5 . E5 . D5 B4|C5 . . . . . G4 .';
const SONGS={
 lull:{bpm:72,ch:'Am F C G F C G C',mel:THEME,kit:'none',lead:'box'},
 work:{bpm:96,ch:'C Am F G F C G C',mel:THEME,kit:'soft',lead:'box'},
 port:{bpm:108,ch:'G C G D Em C D G',mel:'B4 . D5 . G5 F#5 D5 .|E5 . . C5 E5 . G5 .|F#5 . D5 . B4 . D5 .|A4 . . . D5 . C5 .|B4 . E5 . G5 . F#5 E5|E5 . C5 . G5 . E5 .|D5 . F#5 . A5 . F#5 .|G5 . . . D5 . . .',kit:'bounce',lead:'reed'},
 castle:{bpm:114,ch:'Am F C G Am Dm E Am',mel:'A4 . C5 . E5 . C5 A4|F5 . E5 . C5 . . .|G5 . E5 . C5 . E5 .|D5 . B4 . G4 . . .|A4 . E5 . A5 . G5 E5|F5 . D5 . A4 . D5 .|E5 . G#5 . B5 . G#5 .|A5 . . . E5 . . .',kit:'march',lead:'reed'},
 fest:{bpm:124,ch:'Am G F G Am C G Am',mel:'A5 . G5 E5 . E5 G5 .|B4 . D5 . G5 . D5 .|C5 . A4 C5 . F5 E5 .|D5 . . D5 E5 . G5 .|A5 . G5 E5 . E5 A5 .|C6 . B5 G5 . E5 G5 .|D5 . G5 . B5 . A5 G5|A5 . . . E5 . G5 .',kit:'dance',lead:'pluck'},
 night:{bpm:120,ch:'Dm Bb Gm A Dm F Gm A',mel:'D5 . . F5 . . A5 .|Bb4 . D5 . F5 . . .|G5 . F5 . D5 . Bb4 .|C#5 . E5 . A4 . . .|D5 . . A5 . . F5 .|C5 . F5 . A5 . . .|Bb5 . A5 . G5 . D5 .|E5 . C#5 . A4 . . .',kit:'march',lead:'pluck'},
 hill:{bpm:120,ch:'Am F C G Am Dm E Am',mel:'A4 . C5 . E5 . C5 A4|F5 . E5 . C5 . . .|G5 . E5 . C5 . E5 .|D5 . B4 . G4 . . .|A4 . E5 . A5 . G5 E5|F5 . D5 . A4 . D5 .|E5 . G#5 . B5 . G#5 .|A5 . . . E5 . . .',kit:'march',lead:'pluck'},
 dock:{bpm:124,ch:'Dm Bb Gm A Dm F Gm A',mel:'D5 . . F5 . . A5 .|Bb4 . D5 . F5 . . .|G5 . F5 . D5 . Bb4 .|C#5 . E5 . A4 . . .|D5 . . A5 . . F5 .|C5 . F5 . A5 . . .|Bb5 . A5 . G5 . D5 .|E5 . C#5 . A4 . . .',kit:'dance',lead:'brass'},
 boss:{bpm:130,ch:'Am Dm F G F C G C',mel:THEME,kit:'dance',lead:'brass'}
};
const prep=k=>{const s=SONGS[k];if(!s.m)s.m=s.mel.split('|').flatMap(b=>b.split(' ')).map(x=>x==='.'?0:midi(x)),s.c=s.ch.split(' ').map(x=>CHD[x]);return s};
const hz=n=>440*Math.pow(2,(n-69)/12);
function initAudio(){
  const A=window.AudioContext||window.webkitAudioContext;ac=new A({latencyHint:'interactive'});ac.resume();
  const cp=ac.createDynamicsCompressor();cp.threshold.value=-8;cp.ratio.value=4;cp.connect(ac.destination);
  master=ac.createGain();master.gain.value=.9;master.connect(cp);
  /* 列が短いあいだは少しこもり、仲間が増えると音がひらく */
  band=ac.createBiquadFilter();band.type='lowpass';band.frequency.value=20000;band.Q.value=.3;band.connect(master);cine=ac.createGain();cine.gain.value=0;cine.connect(band);
  sfx=ac.createGain();sfx.gain.value=.55;sfx.connect(master);
  const n=ac.sampleRate;noiseBuf=ac.createBuffer(1,n,n);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
}
/* 曲の読み込み。先頭の「カチッ」を探して、機種ごとの再生開始のずれを打ち消す */
const bufs=new Map;
function loadTrack(k){if(bufs.has(k)){const v=bufs.get(k);bufs.delete(k);bufs.set(k,v);return v}
  const p=(async()=>{const r=await fetch(`assets/music/${k}.mp3`);if(!r.ok)throw new Error(k);const a=await r.arrayBuffer();const b=await new Promise((y,n)=>ac.decodeAudioData(a,y,n));
    const d=b.getChannelData(0),m=Math.min(d.length,b.sampleRate*.27|0);let pk=0,at=0;for(let i=0;i<m;i++){const v=Math.abs(d[i]);if(v>pk){pk=v;at=i}}for(let i=Math.max(0,at-80);i<=at;i++)if(Math.abs(d[i])>pk*.5){at=i;break}
    return{b,z:pk>.2?at/b.sampleRate+.2:.3}})();
  bufs.set(k,p);p.catch(()=>bufs.delete(k));while(bufs.size>4)bufs.delete(bufs.keys().next().value);return p}
function voice(t,k,at,from,gain,fade){const T=TRACKS[k],s=ac.createBufferSource(),v=ac.createGain();s.buffer=t.b;s.loop=true;s.loopStart=t.z+T.a;s.loopEnd=t.z+T.b;v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(gain,at+fade);s.connect(v).connect(band);s.start(at,t.z+from);return{s,v,g:gain}}
function hush(x,f){if(!x||!ac)return;const t=ac.currentTime;x.v.gain.cancelScheduledValues(t);x.v.gain.setValueAtTime(x.g,t);x.v.gain.linearRampToValueAtTime(0,t+f);try{x.s.stop(t+f+.05)}catch(e){}}
/* 会話とタイトルの曲 */
let st=null,want=null;
let sy=null;
function story(k){if(want===k)return;storyStop();want=k;if(!ac)return;if(SONGS[k]){const s=prep(k);sy={s,i:0,t:ac.currentTime+.15,d:60/s.bpm/4};band.frequency.setTargetAtTime(20000,ac.currentTime,.1);return}loadTrack(k).then(t=>{if(want!==k)return;band.frequency.setTargetAtTime(20000,ac.currentTime,.1);st=voice(t,k,ac.currentTime+.05,0,.6,.5)}).catch(()=>{})}
function storyStop(){want=null;hush(st,.5);st=null;sy=null}
/* 会話中のオリジナル曲。小さめの音で先に予約していく */
function storyPump(){if(!sy||!ac||ac.state!=='running'||window.__clk)return;if(sy.t<ac.currentTime-.3)sy.t=ac.currentTime+.05;while(sy.t<ac.currentTime+.2){quiet=.55;synthStep(sy.s,sy.i++,sy.t,2,sy.d*4);quiet=1;sy.t+=sy.d}}
let quiet=1;
function env(g,t,a,p,d){p*=quiet;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function osc(f,t,d,type,vol,out=band,cut=0,slide=0){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);env(g,t,.004,vol,d);
  if(cut){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=cut;o.connect(q).connect(g)}else o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)}
function hiss(t,d,vol,type,f,out=band){const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;q.type=type;q.frequency.value=f;env(g,t,.002,vol,d);s.connect(q).connect(g).connect(out);s.start(t,Math.random()*.5);s.stop(t+d+.05)}
const kick=(t,v=.9)=>osc(130,t,.2,'sine',v,band,0,42),snare=(t,v=.35)=>{hiss(t,.13,v,'highpass',1500);osc(190,t,.09,'triangle',v*.7)},hat=(t,v=.12)=>hiss(t,.035,v,'highpass',7500);
function lead(k,n,t,d){const f=hz(n);
  if(k==='box'){osc(f*2,t,.9,'sine',.2);osc(f*4.02,t,.25,'sine',.06)}
  else if(k==='reed'){osc(f,t,d,'sawtooth',.11,band,1700);osc(f*1.006,t,d,'square',.05,band,1500)}
  else if(k==='brass'){osc(f,t,d*1.1,'sawtooth',.14,band,2300);osc(f/2,t,d*1.1,'sawtooth',.09,band,1400);osc(f*2,t,.7,'sine',.07)}
  else{osc(f,t,.32,'triangle',.24);osc(f*2,t,.12,'square',.04,band,3000)}}
function synthStep(s,i,t,L,spb){const st=((i%16)+16)%16,bar=(((i>>4)%8)+8)%8,c=s.c[bar],q=i%4===0,k=s.kit;
    if(k==='none'){}else if(k==='soft'){if(st===0||st===8)kick(t,.5);if(q)hat(t,.1);if(L>2&&(st===4||st===12))snare(t,.12)}
    else if(k==='bounce'){if(st===0||st===8||(L>3&&st===10))kick(t);if(st===4||st===12)snare(t,.22);if(i%2===0&&(L>1||q))hat(t,i%4?.07:.12)}
    else if(k==='march'){if(q)kick(t,st%8?.45:.85);if(st===4||st===12||(L>2&&(st===14||st===15)))snare(t,st>13?.13:.28);if(i%2===0)hat(t,.07)}
    else{if(q)kick(t);if(st===4||st===12)snare(t,.3);if(i%4===2)hat(t,.17);if(L>3&&i%2)hat(t,.05)}
    if(k==='soft'||k==='none'?st%8===0:(st%4===0||st===6||st===14)){const n=st===6||st===8?c[2]:c[0];osc(hz(n-12+(n<40?12:0)),t,spb*.6,'triangle',.4)}
    if(L>=1&&(k==='soft'||k==='none'?st===0||st===8:i%4===2))for(const n of c)osc(hz(n+12),t,spb*(k==='soft'?1.4:.4),k==='soft'?'sine':'sawtooth',k==='soft'?.07:.045,band,1300);
    if(i%2===0&&(L>=2||k==='soft'||k==='none'||bar<2||L===0&&bar%4===0)){const n=s.m[(bar*8+st/2)|0];if(n)lead(s.lead,n,t,spb*.85)}
    if(L>=5){const n=c[(i%4===3?1:i%3)]+24;osc(hz(n),t,.1,'square',.022,band,2600)}
    if(L>=8&&i%2===0){const n=s.m[(bar*8+st/2)|0];if(n)osc(hz(n+(n%12===0||n%12===5||n%12===7?4:3)),t,spb*.7,'triangle',.08)}
    if(L>=8&&st===0&&bar%4===0)hiss(t,.9,.16,'highpass',5000)}
/* 変拍子の伴奏。g は「1拍の長さ（16分音符いくつ分か）」の並びで、句ごとに和音が変わる。長い拍は最後の8分でハットが開く */
function synthOdd(s,i,t,L,spb,m){const bn=Math.floor(i/m.len);let r=i-bn*m.len,ph=0;while(r>=m.pl[ph])r-=m.pl[ph++];const g=m.p[ph],bar=(bn*m.p.length+ph)%8,c=s.c[bar];let k=0,o=r;while(o>=g[k])o-=g[k++];
    const top=r===0,last=k===g.length-1;
    if(o===0){kick(t,top?1:.6);if(k%2||(last&&g.length>2))snare(t,.28);osc(hz((k%2?c[2]:c[0])-12+(c[0]<40?12:0)),t,spb*.6,'triangle',top?.46:.36)}
    if(o===2)hat(t,.17);if(o===4){hiss(t,.12,.16,'highpass',6500);osc(hz(c[0]),t,spb*.3,'triangle',.22)}if(L>3&&i%2)hat(t,.05);
    if(L>=1&&o===2)for(const n of c)osc(hz(n+12),t,spb*.4,'sawtooth',.045,band,1300);
    const n=i%2===0&&s.m[bar*8+(r/2%8)];if(n&&(L>=2||bar<2||L===0&&bar%4===0))lead(s.lead,n,t,spb*.85);
    if(L>=5)osc(hz(c[i%4===3?1:i%3]+24),t,.1,'square',.022,band,2600);
    if(L>=8&&n)osc(hz(n+(n%12===0||n%12===5||n%12===7?4:3)),t,spb*.7,'triangle',.08);
    if(L>=8&&top&&bar%4===0)hiss(t,.9,.16,'highpass',5000)}
/* 拍子。p は句の並び、句は拍の長さの並び（4＝ふつうの拍、6＝1.5倍の長い拍）。
   q は16分音符1つを何目盛りに割るか。連符では q を3や5にして、伴奏は4/4のまま足だけが連符を踏む */
const meter=(n,q,...p)=>{const g=p.flat(),at=[0];for(const v of g)at.push(at[at.length-1]+v);return{n,q,p,g,at,len:at[g.length],pl:p.map(a=>a.reduce((x,y)=>x+y,0))}};
const M44=meter('4/4',1,[4,4,4,4]);
const Clock={on:false,spb:.5,layer:0,rate:1,v:null,key:null,m:M44,b1:0,
  async load(k){if(window.__clk||!ac||SONGS[k])return;this.buf=null;try{this.buf=await loadTrack(k)}catch(e){this.buf=null}},
  /* beat 0 は曲の最初のループ頭。その前の4拍がカウント */
  start(k,bpm){this.stop();this.key=k;this.sy=null;if(SONGS[k]){this.sy=prep(k);this.T=null;this.avg=60/(bpm||this.sy.bpm);this.layer=0;this.run(M44,1,0);return}
    const T=TRACKS[k];this.T=T;this.n=T.beats.length-1-T.lead;this.rate=1;this.avg=(T.b-T.a)/this.n;this.spb=this.avg;this.t0=now()+.12;this.u0=0;this.layer=0;this.lv=-1;this.on=true;this.tk=-99;
    if(ac&&this.buf&&!window.__clk){this.v=voice(this.buf,k,this.t0,0,.85,.03);this.open(0)}},
  /* 書き下ろしの曲を拍子 m、速さ r で鳴らす。1小節以上（4拍以上）のカウントのあと、拍 b1 から始まる */
  run(m,r,b1){this.m=m;this.b1=b1;this.rate=r;this.spb=this.avg/r;this.t0=now()+.2;this.s0=this.next=-m.len*Math.ceil(4/m.g.length);this.on=true;this.tk=-99;if(band&&ac)band.frequency.setTargetAtTime(20000,ac.currentTime,.05)},
  /* 拍 ⇔ 16分音符の位置。拍の長さが不ぞろいでも、拍の番号は1ずつ進む */
  toBeat(s){const m=this.m,w=Math.floor(s/m.len),r=s-w*m.len;let i=0;while(i<m.g.length-1&&r>=m.at[i+1])i++;return this.b1+w*m.g.length+i+(r-m.at[i])/m.g[i]},
  toStep(b){const m=this.m,N=m.g.length;b-=this.b1;const w=Math.floor(b/N),r=b-w*N,i=Math.min(N-1,Math.floor(r));return w*m.len+m.at[i]+(r-i)*m.g[i]},
  /* 拍 n からのずれ（秒） */
  err(b,n){return this.sy?(this.toStep(b)-this.toStep(n))*this.spb/4/this.m.q:(b-n)*this.spb},
  stop(){this.on=false;hush(this.v,.35);this.v=null},
  tempo(r){const t=now();if(this.sy){this.s0+=(t-this.t0)/this.spb*4*this.m.q;this.t0=t;this.rate=r;this.spb=this.avg/r;return}this.u0+=(t-this.t0)*this.rate;this.t0=t;this.rate=r;this.spb=this.avg/r;if(this.v)this.v.s.playbackRate.setValueAtTime(r,t)},
  at(t){if(this.sy)return this.toBeat(this.s0+(t-this.t0)/this.spb*4*this.m.q);const T=this.T;let u=this.u0+(t-this.t0)*this.rate,w=0;const L=T.b-T.a;if(u>=T.b){w=Math.floor((u-T.a)/L);u-=w*L}
    const B=T.beats;let i=Math.floor((u-B[0])/this.avg);i=Math.max(0,Math.min(B.length-2,i));while(i>0&&B[i]>u)i--;while(i<B.length-2&&B[i+1]<=u)i++;return i-T.lead+(u-B[i])/(B[i+1]-B[i])+w*this.n},
  raw(){return this.at(now())},
  beat(ago=0){return this.at(now()-lat()-store.off/1000-ago)},
  open(n){if(this.lv===n||!band)return;this.lv=n;band.frequency.setTargetAtTime([2600,4200,6500,10000][n]||20000,ac.currentTime,.25)},
  pump(){if(!this.on||!ac||ac.state!=='running'||window.__clk)return;
    if(this.sy){for(;;){const t=this.t0+(this.next-this.s0)*this.spb/4/this.m.q;if(t>ac.currentTime+.13)break;if(t>ac.currentTime-.03){const at=Math.max(t,ac.currentTime);const m=this.m;if(this.next<0){const r=(this.next%m.len+m.len)%m.len;if(m.at.includes(r)){osc(r?1250:1700,at,.05,'triangle',.5,sfx);hiss(at,.02,.2,'highpass',5000,sfx)}}else if(m===M44)synthStep(this.sy,this.next,at,this.layer,this.spb);else if(m.q>1){if(this.next%m.q===0)synthStep(this.sy,this.next/m.q,at,this.layer,this.spb);const r=this.next%m.len;if(m.at.includes(r)){osc(r?1250:1700,at,.05,'triangle',.3,sfx);hiss(at,.02,.1,'highpass',5000,sfx)}}else synthOdd(this.sy,this.next,at,this.layer,this.spb,m)}this.next++}return}
    this.open(Math.min(4,this.layer));
    /* 拍の目じるし（木の音）。複雑なリズムでも足場になる */
    if(store.tick===0)return;const b=this.raw(),n=Math.ceil(b);if(n>this.tk&&(n-b)*this.spb<.12){if(this.tk>-99||b<0){const t=ac.currentTime+(n-b)*this.spb;osc(n%4?1250:1700,t,.045,'triangle',n<0?.5:.2,sfx);hiss(t,.02,n<0?.2:.08,'highpass',5000,sfx)}this.tk=n}}
};
/* 効果音の高さは、流れている曲の調に合わせる */
const nt=n=>{const T=Clock.sy?null:Clock.T,r=T?((T.root+6)%12)-6+(T.minor?3:0):0;return hz(72+r+n)};
const S={
  step(p,n){if(!ac)return;osc(nt([0,2,4,7,9,12][n%6]),ac.currentTime,.07,'triangle',p?.28:.15,sfx)},
  bad(){ac&&osc(150,ac.currentTime,.14,'sawtooth',.2,sfx,700,90)},
  ring(n){if(!ac)return;const t=ac.currentTime;for(let i=0;i<4+Math.min(5,n);i++)osc(nt([0,4,7,12,16,19,24,28,31][i]),t+i*.045,.35,'triangle',.3,sfx);hiss(t,.4,.14,'highpass',6000,sfx)},
  cut(){if(!ac)return;const t=ac.currentTime;osc(520,t,.3,'square',.16,sfx,1800,130);hiss(t,.15,.25,'bandpass',1800,sfx)},
  boom(v=1){if(!ac)return;const t=ac.currentTime;hiss(t,.4,.7*v,'lowpass',600,sfx);osc(90,t,.35,'sine',.7*v,sfx,0,34)},
  warn(){ac&&osc(1050,ac.currentTime,.05,'square',.07,sfx)},
  ui(){ac&&osc(880,ac.currentTime,.05,'triangle',.22,sfx)},
  ok(){if(!ac)return;const t=ac.currentTime;osc(660,t,.09,'triangle',.3,sfx);osc(990,t+.07,.16,'triangle',.3,sfx)},
  type(){ac&&osc(520,ac.currentTime,.02,'square',.04,sfx)},
  win(){if(!ac)return;const t=ac.currentTime;[-12,-8,-5,0,4,7,12].forEach((n,i)=>{osc(nt(n),t+i*.09,.6,'triangle',.28,sfx);osc(nt(n+12),t+i*.09,.3,'sine',.1,sfx)})}
};
/* 端末ごとの音の遅れを、実際の操作から学ぶ。ずれが揃っている時だけ、少しずつ直す */
const Learn={e:[],add(er){const a=this.e;a.push(er*1000);if(a.length>14)a.shift();if(a.length<10)return;const m=[...a].sort((x,y)=>x-y),md=m[m.length>>1],sp=m[m.length-3]-m[2];if(Math.abs(md)>22&&sp<95){const d=Math.round(clamp(md*.5,-30,30));store.off=clamp(store.off+d,-150,350);this.e=a.map(v=>v-d);save()}}};
const now=()=>window.__clk?window.__clk():ac?ac.currentTime:0;
const lat=()=>{const l=ac&&ac.outputLatency||0;return l<.4?l:0};
setInterval(()=>{Clock.pump();storyPump()},25);
