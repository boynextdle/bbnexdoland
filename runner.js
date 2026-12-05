/* bbnexdo PET add-on: PLAY = endless runner (coins, x2 item, big bird) + photo frames in the shop.
   Load it AFTER the main script with a script tag whose src is runner.js, placed just before the closing body tag. */
(function(){
'use strict';
const KINDS=['dbl','fire','dj'],OS=5,STAND=56,DUCK=30,PX=70,RS=1.15;

/* ---------- style + DOM ---------- */
const css=document.createElement('style');
css.textContent=`
#rpause,#rover{justify-content:center}
#rstop{position:absolute;top:max(14px,env(safe-area-inset-top));left:max(14px,env(safe-area-inset-left));font-size:1rem;font-weight:700}
.rpad{position:absolute;bottom:max(8px,env(safe-area-inset-bottom));width:min(34vw,230px);height:58px;font-size:2rem;font-weight:700;opacity:.9;touch-action:none;padding:0}
#rbd{left:max(16px,env(safe-area-inset-left))}#rbj{right:max(16px,env(safe-area-inset-right))}
body.run #mute,body.rcount #mute{display:none}
body.rpause #mute,body.rover #mute{top:14px;bottom:auto}
#ragain,#rres,#facc{background:var(--ac);color:var(--acink)}
#frb{position:absolute;top:14px;right:250px;font-size:1.2rem}
#frb.on{background:#6fe06a}
#friends{justify-content:center}
#friends .card{overflow-y:auto}
.fbox{display:flex;align-items:center;gap:8px;justify-content:space-between}
#fcode{font-size:1.5rem;letter-spacing:3px}
.fin{width:100%;border:3px solid var(--ink);padding:8px;font:inherit;background:#fff;color:var(--ink);-webkit-user-select:text;user-select:text;touch-action:manipulation;text-transform:uppercase}
.frow{display:flex;gap:8px}.frow .fin{flex:1}
.emos{display:flex;gap:6px}.emos button{flex:1;padding:8px 0;font-size:1.3rem}
#flist{max-height:20vh}
#femo{position:fixed;left:50%;top:84px;transform:translateX(-50%);font-size:1.6rem;font-weight:700;color:#fff;text-shadow:2px 2px 0 var(--ink),-2px -2px 0 var(--ink),2px -2px 0 var(--ink),-2px 2px 0 var(--ink);opacity:0;pointer-events:none;z-index:9;white-space:nowrap}
#femo.on{animation:femo 2.2s}
@keyframes femo{0%{opacity:0;transform:translate(-50%,10px)}10%{opacity:1;transform:translate(-50%,0)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px)}}
#finv{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:9;pointer-events:none}
#finv .card{pointer-events:auto}
`;
document.head.appendChild(css);
const wrap=document.createElement('div');
wrap.innerHTML=`
<section id="rhud" class="scr" hidden>
  <button id="rstop" class="sm" type="button" aria-label="Stop">❚❚</button>
  <button id="rbd" class="rpad" type="button" aria-label="Duck">▼</button>
  <button id="rbj" class="rpad" type="button" aria-label="Jump">▲</button>
</section>
<section id="rpause" class="scr" hidden><div class="card"><h2>PAUSED</h2>
  <button id="rres" type="button">RESUME</button><button id="rquit" type="button">QUIT RUN</button></div></section>
<section id="rover" class="scr" hidden><div class="card"><h2>CRASHED!</h2><p id="ros"></p>
  <button id="ragain" type="button">PLAY AGAIN</button><button id="rhome" type="button">BACK HOME</button></div></section>`;
while(wrap.firstChild)document.body.appendChild(wrap.firstChild);
if(typeof rec.best!=='number')rec.best=0;

/* ---------- sprites ---------- */
const SH={
 cactus:['...kk...','..kggk..','..kggk.k','k.kggkgk','kgkggkgk','kgkggkgk','.kkggkkk','...kggk.','...kggk.','...kggk.','...kkkk.'],
 rock:['..kkkk..','.kgllgk.','kgglggk.','kggggggk','kggggggk','kkkkkkkk'],
 mushroom:['..kkkk..','.kgglgk.','kglggggk','kggggglk','.kkkkkk.','..kwwk..','..kwwk..','..kkkk..'],
 pan:['..kkkk..','.kggggk.','kggllggk','kggggggk','kggggggk','.kggggk.','..kkkk..','...kgk..','...kgk..','...kkk..']
};
const BIRD=[["dk..kkkk..kd","dk.kggggk.kd","ddkggggggkdd","ddkgewwegkdd","dddgwwwwgddd","dddkgyygkddd","dddggggggddd","kkkggwwggkkk","..kgwwwwgk..","...kgwwgk...","...kggggk...","....kkkk...."],
 ["....kkkk....","...kggggk...","..kggggggk..","kkkgewwegkkk","dddgwwwwgddd","ddddgyygdddd","dddggggggddd","dddggwwggddd","ddkgwwwwgkdd","ddkkgwwgkkdd","dk.kggggk.kd","dk..kkkk..kd"]];
const rc={};
const rspr=(sh,col)=>rc[sh+col]||(rc[sh+col]=sp(SH[sh],{k:K,g:col,l:'#fff',w:'#fff'}));
const shade=h=>'#'+rgb(h).map(v=>Math.round(v*.72).toString(16).padStart(2,'0')).join('');
const bspr=(col,f)=>rc['b'+col+f]||(rc['b'+col+f]=sp(BIRD[f],{k:K,g:col,d:shade(col),w:'#fff',e:K,y:'#ffc83c'}));
const IS={
 dbl:sp(['..kkkk..','.kppppk.','kpwppppk','kppppppk','kppppppk','kppppppk','.kppppk.','..kkkk..'],{k:K,p:'#ff5d8f',w:'#fff'}),
 fire:sp(['...kk...','..kyyk..','.kyyoyk.','.kyoooyk','kyoowoyk','kyooooyk','.kyooyk.','..kkkk..'],{k:K,y:'#ffd24a',o:'#ff6a3d',w:'#fff'}),
 dj:sp(['...kk...','..kwwk..','.kwwwwk.','kwwkkwwk','..kwwk..','.kwwwwk.','kwwkkwwk','.kkkkkk.'],{k:K,w:'#8fe3ff'}),
 coin:sp(['..kkkk..','.kyyyyk.','kywyyyyk','kyyyyyyk','kyyyyyyk','kyyyyyyk','.kyyyyk.','..kkkk..'],{k:K,y:'#ffd24a',w:'#fff'})
};

/* ---------- runner state ---------- */
let rp={y:0,vy:0,n:0,duck:false},ro=[],ri=[],rk=[],rs=0,rd=0,rb=6,re=0,rn=0,rf=0,rv=0,rg=0,rcd=3,rban=0,rOverAt=0,wantDuck=false,rnd=Math.random,versus=null,conn=null,fr={name:'',pid:0,code:''};
const rt={dbl:0,fire:0,dj:0};
const isRun=()=>st==='rcount'||st==='run'||st==='rpause'||st==='rover';
function resetRun(){rp={y:0,vy:0,n:0,duck:false};ro=[];ri=[];rk=[];rs=0;rd=0;rb=6;re=0;rn=420;rf=0;rv=0;rt.dbl=rt.fire=rt.dj=0;rg=0;rban=0}
function startRun(){if(!pet)return;rnd=(versus&&versus.on)?mulberry(versus.seed):Math.random;resetRun();rcd=3;ti=pet.id;show('rcount')}
const maxJ=()=>rt.dj>0?2:1;
function jump(air){rp.vy=air?12:13.5;rp.n++;sfx(600+rp.n*140,.09)}
function press(){if(st!=='run')return;if(rp.y<=0){rp.n=0;jump()}else if(rp.n<maxJ())jump(1);else rf=8}
function rPause(){if(st==='run'&&!(versus&&versus.on)){wantDuck=false;saveH();show('rpause')}}
function grab(k){if(k==='dbl')rt.dbl=5;if(k==='dj')rt.dj=5;if(k==='fire'){rt.fire=2;rv=2.6}sfx(880,.15)}
function spawn(){
  const th=TH[ti],r=[rnd(),rnd(),rnd(),rnd(),rnd(),rnd(),rnd()];   // fixed number of draws per spawn, so a shared seed gives the same course
  if(re>7&&r[0]<.35)ro.push({bird:1,col:th.fc,x:W+40,y:GY-142,w:96,h:96});   // big bird: bottom GY-46, top GY-142 (a single jump cannot clear it)
  else{
    const s=rspr(th.sh,th.oc),w=s.width*OS,h=s.height*OS,n=r[1]<.25?2:1;
    for(let i=0;i<n;i++)ro.push({s,x:W+30+i*(w+4),y:GY-h,w,h});
  }
  const gap=rb*40+190+r[2]*220;rn=gap;
  const mx=W+30+gap/2;
  if(r[3]<.5){for(let i=0;i<4;i++)rk.push({x:mx-54+i*36,y:GY-52})}
  else{for(let i=0;i<5;i++)rk.push({x:mx-72+i*36,y:GY-60-Math.round(Math.sin(Math.PI*i/4)*80)})}
  if(r[4]<.65)ri.push({k:KINDS[Math.floor(r[5]*3)],x:W+30+gap*.78,y:r[6]<.5?GY-70:GY-175});   // 65% item drop per gap, no timer
}
function update(dt){
  const sec=dt/60,fire=rt.fire>0,m=rt.dbl>0?2:1;
  re+=sec;rs+=15*sec*m;
  for(const k in rt)rt[k]=Math.max(0,rt[k]-sec);
  rv=Math.max(0,rv-sec);rb=Math.min(6+re/12,12);
  const v=rb*(fire?1.8:1);
  rf-=dt;if(rf>0&&rp.y<=0){rp.n=0;jump();rf=0}
  rp.duck=wantDuck&&rp.y<=0;
  rp.vy-=(wantDuck&&rp.y>0?1.6:.7)*dt;rp.y+=rp.vy*dt;
  if(rp.y<=0){rp.y=0;rp.vy=0;rp.n=0}
  rd+=v*dt;
  if(versus&&versus.on&&frame%12===0)send({t:'st',s:Math.floor(rs),x:Math.round(rd)});
  const tn=(pet.id+Math.floor(rs/500))%6;if(tn!==ti){ti=tn;rban=150}
  rn-=v*dt;if(rn<=0)spawn();
  [ro,ri,rk].forEach(a=>a.forEach(o=>o.x-=v*dt));
  ro=ro.filter(o=>o.x>-120);ri=ri.filter(o=>o.x>-60);rk=rk.filter(o=>o.x>-40);
  const bot=GY-rp.y,top=bot-(rp.duck?DUCK:STAND),a={l:PX+12,r:PX+36,t:top+3,b:bot-2};
  rk=rk.filter(c=>{if(a.r>c.x&&a.l<c.x+24&&a.b>c.y&&a.t<c.y+24){hs.coins+=m;rg+=m;sfx(1000,.05);return false}return true});
  ri=ri.filter(it=>{if(a.r>it.x&&a.l<it.x+32&&a.b>it.y&&a.t<it.y+32){grab(it.k);return false}return true});
  if(rv<=0)for(const o of ro){const mx=o.bird?10:3;if(a.r>o.x+mx&&a.l<o.x+o.w-mx&&a.b>o.y+3&&a.t<o.y+o.h-3){crash();return}}
}
function crash(){
  rOverAt=performance.now();sfx(160,.3);
  const sc=Math.floor(rs),nb=sc>rec.best;if(nb)rec.best=sc;
  pet.ene=cl(pet.ene-15);pet.hun=cl(pet.hun-6);pet.hap=cl(pet.hap+10);addXp(3+Math.floor(sc/100));
  save();saveH();
  setT('ros','SCORE '+sc+'   COINS +'+rg+(nb?'   NEW BEST!':'   BEST '+rec.best));
  if(versus&&versus.on){
    versus.on=false;versus.me=sc;send({t:'end',s:sc});
    if(versus.fe!=null||!(conn&&conn.open))vsFinish();else setT('ros','SCORE '+sc+'   Waiting for '+versus.fname+'...');
  }
  show('rover');
}

/* ---------- run drawing ---------- */
function runBg(o){
  const th=TH[ti],b0=Math.round(LH*.35);
  x.fillStyle=C('sky');x.fillRect(0,0,W,LH);
  x.fillStyle=C('band');x.fillRect(0,b0,W,GY-b0+14);
  if(th.st){x.fillStyle='#fff';for(let i=0;i<30;i++)if((frame>>4)%3!==i%3)x.fillRect((i*97)%W,(i*53)%120,3,3)}
  if(th.orb){x.fillStyle=th.orb;[3,5,7,7,7,5,3].forEach((n,i)=>x.fillRect(W-150-n*4,40+i*8,n*8,8))}
  x.fillStyle='rgba(255,255,255,.85)';
  [[120,60],[420,90],[690,50]].forEach(([cx,cy],i)=>{const ox=((cx-o*.1*(i+1))%(W+100)+W+100)%(W+100)-50;x.fillRect(ox+8,cy,24,8);x.fillRect(ox,cy+8,48,8)});
  if(th.snow){x.fillStyle='#fff';for(let i=0;i<36;i++)x.fillRect((i*71+frame*(.3+i%3*.2))%W,(i*37+frame*(.7+i%4*.25))%GY,3,3)}
  const HS=[36,52,70,52,44,62,80,62,48,36],fo=(o*.25)%400,f0=Math.floor(fo/40);
  x.fillStyle=C('far');for(let i=0;i<=W/40+2;i++){const h=HS[(i+f0)%10];x.fillRect(i*40-fo%40,GY-h,40,h)}
  x.fillStyle=C('gr');x.fillRect(0,GY,W,14);
  x.fillStyle=C('dt');x.fillRect(0,GY+14,W,LH-GY-14);
  x.fillStyle=K;x.globalAlpha=.25;for(let i=-1;i<W/90+1;i++){x.fillRect(i*90+20-o%90,GY+36,24,4);x.fillRect(i*90+60-o%90,GY+54,12,4)}
  x.globalAlpha=1;
}
function drawRun(){
  ro.forEach(o=>{
    if(o.bird)x.drawImage(bspr(o.col,(frame>>3)%2),Math.round(o.x),o.y,o.w,o.h);
    else x.drawImage(o.s,Math.round(o.x),o.y,o.w,o.h);
  });
  rk.forEach(c=>{const w=Math.round(24*(.35+.65*Math.abs(Math.cos(frame*.1+c.x*.04))));x.drawImage(IS.coin,Math.round(c.x+12-w/2),c.y,w,24)});
  ri.forEach(it=>{
    const y=Math.round(it.y+Math.sin(frame*.1+it.x)*4);
    x.drawImage(IS[it.k],Math.round(it.x),y,32,32);
    if(it.k==='dbl')txt('x2',it.x+16,y+21,13,'center');
  });
  const air=rp.y>0,fr=(!air&&st==='run'&&(frame>>3)%2)?1:0,bot=Math.round(GY-rp.y);
  x.fillStyle='rgba(0,0,0,.2)';x.fillRect(PX+24-Math.max(10,24-rp.y*.1),GY+2,Math.max(20,48-rp.y*.2),6);
  if(rt.fire>0)for(let i=0;i<3;i++)x.drawImage(IS.fire,PX-10-i*26,bot-34-i*3+(frame*3+i*7)%5,32,32);
  if(rt.dj>0)x.drawImage(IS.dj,PX-12,bot-50,16,16);
  drawChar(pet.id,PX+24,bot+4,RS,fr,1,rp.duck?.5:1,pet.sick);
  txt(String(Math.floor(rs)),W-16,36,28,'right');
  txt('COINS '+hs.coins,W-16,58,16,'right');
  txt('BEST '+Math.max(rec.best,Math.floor(rs)),W-16,76,13,'right');
  let i=0;for(const k of KINDS)if(rt[k]>0){x.drawImage(IS[k],72+i*92,12,32,32);txt(rt[k].toFixed(1)+'s',110+i*92,36,16,'left');i++}
  if(versus&&versus.fname)txt(versus.fname+': '+(versus.fe!=null?versus.fe+' (done)':versus.fs),W/2,22,15,'center');
  if(rban>0){rban--;txt('NEW THEME: '+TH[ti].n,W/2,100,18,'center')}
  if(st==='rcount')txt(rcd>0?String(Math.ceil(rcd)):'GO!',W/2,LH*.45,96,'center');
}
function runFrame(now){
  const dt=Math.max(0,Math.min((now-last)/16.667,2.5));last=now;frame++;
  x.imageSmoothingEnabled=false;
  KEYS.forEach(k=>{const t=rgb(TH[ti][k]);cs[k]=cs[k].map((v,i)=>v+(t[i]-v)*Math.min(1,.06*dt))});
  if(st==='rcount'){rcd-=dt/60;if(rcd<=0)show('run')}
  if(st==='run')update(dt);
  x.clearRect(0,0,W,LH);runBg(rd);drawRun();
  X.imageSmoothingEnabled=false;X.drawImage(vc,0,0,cv.width,cv.height);
  requestAnimationFrame(loop);
}

/* ---------- hook into the main game ---------- */
const _loop=loop;
loop=function(now){if(isRun())runFrame(now);else _loop(now)};
const _show=show;
show=function(s){
  _show(s);
  $('rhud').hidden=!(s==='run'||s==='rcount');$('rpause').hidden=s!=='rpause';$('rover').hidden=s!=='rover';$('friends').hidden=s!=='friends';if(s==='friends')renderF();
  if(s==='lobby')setT('bestL',rec.days?'BEST: DAY '+rec.days+'   RUN '+(rec.best||0):'');
};
const _act=act;
act=function(a){
  if(a==='play'){
    if(!pet||st!=='home')return;
    if(pet.sleep){say('Zzz... shh!');return}
    if(pet.ene<20){say('Too tired to play');return}
    startRun();return;
  }
  _act(a);
};
$('rbj').addEventListener('pointerdown',e=>{e.preventDefault();press()});
$('rbd').addEventListener('pointerdown',e=>{e.preventDefault();wantDuck=true});
['pointerup','pointerleave','pointercancel'].forEach(t=>$('rbd').addEventListener(t,()=>{wantDuck=false}));
cv.addEventListener('pointerdown',e=>{if(st==='run'){e.preventDefault();press()}});
$('rstop').onclick=rPause;
$('rres').onclick=()=>show('run');
$('rquit').onclick=()=>{wantDuck=false;versus=null;show('home')};
$('ragain').onclick=()=>{if(versus&&conn&&conn.open)sendInvite();else{versus=null;startRun()}};
$('rhome').onclick=()=>{versus=null;show('home')};
addEventListener('keydown',e=>{
  const c=e.code;
  if(st==='run'){
    if(!e.repeat&&['Space','ArrowUp','KeyW'].includes(c))press();
    if(['ArrowDown','KeyS'].includes(c))wantDuck=true;
    if(c==='Escape'||c==='KeyP')rPause();
  }else if(st==='rpause'){if(c==='Escape'||c==='KeyP')show('run')}
  else if(st==='rover'&&(c==='Enter'||c==='Space')&&performance.now()-rOverAt>500)startRun();
});
addEventListener('keyup',e=>{if(['ArrowDown','KeyS'].includes(e.code))wantDuck=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)rPause()});

/* ---------- photo frames (shop items you can put your own photo in) ---------- */
const FRAMES=[
 {id:'pframe1',name:'Photo Frame (Wood)',cat:'Living',price:40,x:172,y:171,w:24,h:28,b:3,c:['#b8763e','#d9a566','#6b4128']},
 {id:'pframe2',name:'Photo Frame (Pink)',cat:'Living',price:50,x:141,y:110,w:20,h:22,b:3,c:['#ee9aa0','#f7c4c0','#a84a5a']},
 {id:'pframe3',name:'Photo Frame (Gold)',cat:'Living',price:80,x:98,y:76,w:32,h:24,b:3,c:['#e0b030','#ffe27a','#8a6a10']}
];
function mkFrame(f){
  const c=document.createElement('canvas');c.width=f.w;c.height=f.h;const g=c.getContext('2d'),b=f.b,[m,hi,dk]=f.c;
  g.fillStyle=dk;g.fillRect(0,0,f.w,f.h);g.fillStyle=m;g.fillRect(1,1,f.w-2,f.h-2);
  g.fillStyle=hi;g.fillRect(1,1,f.w-2,1);g.fillRect(1,1,1,f.h-2);
  g.clearRect(b,b,f.w-2*b,f.h-2*b);
  g.fillStyle=dk;g.fillRect(b-1,b-1,f.w-2*b+2,1);g.fillRect(b-1,f.h-b,f.w-2*b+2,1);g.fillRect(b-1,b-1,1,f.h-2*b+2);g.fillRect(f.w-b,b-1,1,f.h-2*b+2);
  return c;
}
function compose(f){
  const w=f.w*2,h=f.h*2,g=f.im.getContext('2d'),ix=f.b*2,iy=f.b*2,iw=w-4*f.b,ih=h-4*f.b;
  g.clearRect(0,0,w,h);g.imageSmoothingEnabled=true;
  if(f.photo&&f.photo.naturalWidth){
    const pw=f.photo.naturalWidth,ph=f.photo.naturalHeight,s=Math.max(iw/pw,ih/ph),sw=iw/s,sh=ih/s;
    g.drawImage(f.photo,(pw-sw)/2,(ph-sh)/2,sw,sh,ix,iy,iw,ih);
  }else{
    g.fillStyle='#cfe8ff';g.fillRect(ix,iy,iw,ih);g.fillStyle='#ffe27a';g.fillRect(ix+iw*.6,iy+ih*.15,iw*.2,iw*.2);
    g.fillStyle='#8fd16a';g.fillRect(ix,iy+ih*.66,iw,ih*.34);g.fillStyle='#5aa05a';g.fillRect(ix+iw*.1,iy+ih*.56,iw*.4,ih*.12);
  }
  g.imageSmoothingEnabled=false;g.drawImage(f.fc,0,0,w,h);
}
function setPhoto(f,url){const im=new Image();im.onload=()=>{f.photo=im;compose(f)};im.src=url}
FRAMES.forEach(f=>{
  f.fc=mkFrame(f);f.img=f.fc.toDataURL().split(',')[1];f.z=60;
  f.im=document.createElement('canvas');f.im.width=f.w*2;f.im.height=f.h*2;f.im.complete=true;
  compose(f);CAT.push(f);
  let u=null;try{u=localStorage.getItem('bbn-photo-'+f.id)}catch(e){}
  if(u)setPhoto(f,u);
});
CAT.sort((a,b)=>a.z-b.z);
let target=null;
const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.style.display='none';document.body.appendChild(inp);
function pickPhoto(f){target=f;inp.value='';inp.click()}
inp.onchange=()=>{
  const file=inp.files&&inp.files[0];if(!file||!target)return;const f=target;
  const fr=new FileReader();
  fr.onerror=()=>toast('Could not read photo');
  fr.onload=()=>{
    const im=new Image();
    im.onerror=()=>toast('Not a valid image');
    im.onload=()=>{
      const iw=f.w-2*f.b,ih=f.h-2*f.b,cw=120,ch=Math.round(120*ih/iw),c=document.createElement('canvas');c.width=cw;c.height=ch;
      const g=c.getContext('2d'),pw=im.naturalWidth,ph=im.naturalHeight,s=Math.max(cw/pw,ch/ph),sw=cw/s,sh=ch/s;
      g.drawImage(im,(pw-sw)/2,(ph-sh)/2,sw,sh,0,0,cw,ch);
      const url=c.toDataURL('image/jpeg',.85);
      try{localStorage.setItem('bbn-photo-'+f.id,url)}catch(e){toast('Storage full')}
      setPhoto(f,url);toast('Photo added!');sfx(880,.12);
    };
    im.src=fr.result;
  };
  fr.readAsDataURL(file);
};
const _sr=shopRender;
shopRender=function(){
  _sr();
  document.querySelectorAll('#slist .it').forEach(row=>{
    const nm=row.querySelector('.in b'),f=nm&&FRAMES.find(q=>q.name===nm.textContent);
    if(f&&hs.own[f.id]){const b=document.createElement('button');b.type='button';b.textContent='PHOTO';b.onclick=()=>pickPhoto(f);row.insertBefore(b,row.lastChild)}
  });
};
cv.addEventListener('click',e=>{
  if(st!=='home')return;
  const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*cv.width,py=(e.clientY-r.top)/r.height*RH;
  const hx=(px-houseOx())/2,hy=py/2;
  for(const f of FRAMES)if(hs.put[f.id]&&hx>=f.x&&hx<=f.x+f.w&&hy>=f.y&&hy<=f.y+f.h){pickPhoto(f);return}
});
/* ---------- friends: online, real-time (PeerJS / WebRTC) ---------- */
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PREF='bbnpet-',AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',EM=['❤️','👋','😂','⭐','🎉'];
const gen=()=>Array.from({length:6},()=>AB[Math.floor(Math.random()*AB.length)]).join('');
let myCode='';try{myCode=localStorage.getItem('bbn-fcode')||''}catch(e){}
if(!/^[A-Z2-9]{6}$/.test(myCode)){myCode=gen();try{localStorage.setItem('bbn-fcode',myCode)}catch(e){}}
let peer=null,pstate='off',fstatus='OFFLINE',pend=null,lastEmo=0,friends=[];
try{friends=JSON.parse(localStorage.getItem('bbn-friends'))||[]}catch(e){}
if(!Array.isArray(friends))friends=[];
const saveF=()=>{try{localStorage.setItem('bbn-friends',JSON.stringify(friends.slice(0,20)))}catch(e){}};
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f<>&"'`]/g,'').slice(0,12);
function myName(){let n='';try{n=localStorage.getItem('bbn-pname')||''}catch(e){}return clean(n)||(pet?CH[pet.id].n:'Player')}

const fw=document.createElement('div');
fw.innerHTML=`
<section id="friends" class="scr" hidden><div class="card shopc">
  <div class="top"><h2>FRIENDS</h2><div class="coin" id="fst">OFFLINE</div></div>
  <div class="fbox"><span>MY CODE <b id="fcode">------</b></span><button id="fcopy" type="button">COPY</button></div>
  <input id="fname" class="fin" maxlength="12" placeholder="YOUR NAME" autocomplete="off" style="text-transform:none">
  <div class="frow" id="frow"><input id="fin" class="fin" maxlength="6" placeholder="FRIEND CODE" autocomplete="off" autocapitalize="characters"><button id="fgo" type="button">CONNECT</button></div>
  <div class="list" id="flist"></div>
  <div id="fact" hidden>
    <p id="fwho"></p>
    <button id="fvs" type="button" style="width:100%;margin:8px 0">VERSUS RUN</button>
    <div class="emos" id="femos"></div>
    <button id="fbye" type="button" style="width:100%;margin-top:8px">DISCONNECT</button>
  </div>
  <button id="fclose" type="button">CLOSE</button>
</div></section>
<div id="finv" hidden><div class="card"><h2 id="finvt">RACE!</h2><button id="facc" type="button">ACCEPT</button><button id="fdec" type="button">DECLINE</button></div></div>
<div id="femo"></div>`;
while(fw.firstChild)document.body.appendChild(fw.firstChild);
const frb=document.createElement('button');frb.id='frb';frb.type='button';frb.className='sm';frb.textContent='👥';frb.setAttribute('aria-label','Friends');
$('home').appendChild(frb);
EM.forEach((e,i)=>{const b=document.createElement('button');b.type='button';b.textContent=e;b.onclick=()=>{send({t:'emo',e:i});showEmo('You',e)};$('femos').appendChild(b)});
['fin','fname'].forEach(id=>$(id).addEventListener('keydown',e=>e.stopPropagation()));   // typing must not trigger game keys
try{$('fname').value=localStorage.getItem('bbn-pname')||''}catch(e){}
$('fname').oninput=()=>{try{localStorage.setItem('bbn-pname',clean($('fname').value))}catch(e){}};
$('fin').oninput=()=>{$('fin').value=$('fin').value.toUpperCase().replace(/[^A-Z2-9]/g,'')};

function setStatus(t){fstatus=t;renderF()}
function loadLib(cb){
  if(window.Peer)return cb();
  const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  s.onload=cb;s.onerror=()=>{pstate='off';setStatus('NO NETWORK LIBRARY')};document.head.appendChild(s);
}
function netInit(){
  if(peer||pstate==='boot')return;pstate='boot';setStatus('CONNECTING...');
  loadLib(()=>{
    peer=new window.Peer(PREF+myCode);
    peer.on('open',()=>{pstate='on';setStatus(conn&&conn.open?'CONNECTED':'ONLINE')});
    peer.on('error',e=>{
      if(e&&e.type==='unavailable-id'){try{peer.destroy()}catch(x){}peer=null;pstate='off';myCode=gen();try{localStorage.setItem('bbn-fcode',myCode)}catch(x){}netInit();return}
      if(e&&e.type==='peer-unavailable'){if(conn&&!conn.open)conn=null;setStatus('FRIEND NOT ONLINE');return}
      setStatus('NETWORK ERROR');
    });
    peer.on('disconnected',()=>{pstate='boot';setStatus('RECONNECTING...');try{peer.reconnect()}catch(x){}});
    peer.on('connection',c=>{if(conn&&conn.open){try{c.close()}catch(x){}return}attach(c)});
  });
}
function attach(c){
  conn=c;fr={name:'',pid:0,code:String(c.peer||'').slice(PREF.length)};
  c.on('open',()=>{send({t:'hi',n:myName(),i:pet?pet.id:0});setStatus('CONNECTED')});
  c.on('data',onData);
  c.on('close',()=>{if(conn===c)drop('Friend left')});
  c.on('error',()=>{if(conn===c)drop('Connection error')});
}
function drop(m){
  conn=null;fr.name='';pend=null;
  if(versus&&versus.me!=null)vsFinish();
  setStatus(pstate==='on'?'ONLINE':fstatus);toast(m);$('finv').hidden=true;
}
function send(o){if(conn&&conn.open){try{conn.send(o)}catch(e){}}}
function connectTo(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z2-9]/g,'');
  if(code.length!==6){toast('Code must be 6 characters');return}
  if(code===myCode){toast('That is your own code');return}
  if(!peer||pstate!=='on'){toast('Not online yet');return}
  if(conn&&conn.open){toast('Already connected');return}
  const c=peer.connect(PREF+code,{reliable:true,serialization:'json'});
  attach(c);setStatus('CONNECTING...');
  setTimeout(()=>{if(conn===c&&!c.open){try{c.close()}catch(x){}conn=null;setStatus('FRIEND NOT ONLINE')}},12000);
}
const num=(v,max)=>Math.max(0,Math.min(max,Math.floor(+v)||0));
function onData(d){
  if(!d||typeof d!=='object')return;
  switch(d.t){
    case 'hi':fr.name=clean(d.n)||'Friend';fr.pid=num(d.i,5);addFriend(fr.code,fr.name);setStatus('CONNECTED');toast('Connected: '+fr.name);sfx(880,.1);break;
    case 'emo':{const now=performance.now();if(now-lastEmo<400)return;lastEmo=now;showEmo(fr.name||'Friend',EM[num(d.e,4)]);break}
    case 'inv':onInvite(num(d.seed,2147483647));break;
    case 'acc':if(pend){const sd=pend.seed;pend=null;beginVersus(sd)}break;
    case 'dec':if(pend){pend=null;toast((fr.name||'Friend')+' declined')}break;
    case 'st':if(versus)versus.fs=num(d.s,999999);break;
    case 'end':if(versus){versus.fe=num(d.s,999999);if(st==='rover')vsFinish()}break;
    case 'bye':drop('Friend left');break;
  }
}
function addFriend(code,name){if(!code)return;const f=friends.find(q=>q.code===code);if(f)f.name=name;else friends.unshift({code,name});saveF()}
function showEmo(name,e){const el=$('femo');el.textContent=name+' '+e;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');sfx(900,.08)}
function sendInvite(){
  if(!(conn&&conn.open)){toast('Connect to a friend first');return}
  const sd=Math.floor(Math.random()*2147483647);pend={seed:sd};
  send({t:'inv',seed:sd});toast('Invite sent...');
  setTimeout(()=>{if(pend&&pend.seed===sd){pend=null;toast('No answer')}},20000);
}
function onInvite(sd){
  if(!pet||st==='run'||st==='rcount'||st==='rpause'||st==='hatch'||st==='select'||st==='lobby'){send({t:'dec'});return}
  setT('finvt',(fr.name||'Friend')+' wants to race!');$('finv').dataset.seed=sd;$('finv').hidden=false;sfx(1000,.12);
}
function beginVersus(sd){versus={seed:sd,on:true,me:null,fe:null,fs:0,paid:0,fname:fr.name||'Friend'};startRun()}
function vsFinish(){
  if(!versus||versus.paid||versus.me==null)return;
  const fe=versus.fe!=null?versus.fe:versus.fs,me=versus.me,w=me>fe?30:me<fe?10:20;
  versus.paid=1;hs.coins+=w;saveH();
  setT('ros','YOU '+me+'   '+versus.fname+' '+fe+'   '+(me>fe?'YOU WIN!':me<fe?'YOU LOSE':'DRAW')+'   +'+w+' COINS');
}
function renderF(){
  setT('fcode',myCode);setT('fst',fstatus);
  const on=!!(conn&&conn.open&&fr.name);
  $('fact').hidden=!on;if(on)setT('fwho','● '+fr.name);
  $('frow').hidden=on;$('fname').hidden=on;$('flist').hidden=on;   // connected view stays compact on small screens
  frb.classList.toggle('on',on);
  const ls=$('flist');ls.innerHTML='';
  friends.forEach(f=>{
    const r=document.createElement('div');r.className='it';
    const inf=document.createElement('div');inf.className='in';inf.innerHTML='<b></b><span></span>';
    inf.firstChild.textContent=f.name||'Friend';inf.lastChild.textContent=f.code;
    const go=document.createElement('button');go.type='button';go.textContent='CONNECT';go.disabled=on||pstate!=='on';go.onclick=()=>connectTo(f.code);
    const rm=document.createElement('button');rm.type='button';rm.textContent='✕';rm.style.minWidth='44px';
    rm.onclick=()=>{friends=friends.filter(q=>q.code!==f.code);saveF();renderF()};
    r.appendChild(inf);r.appendChild(go);r.appendChild(rm);ls.appendChild(r);
  });
}
frb.onclick=()=>{netInit();show('friends')};
$('fclose').onclick=()=>show('home');
$('fgo').onclick=()=>connectTo($('fin').value);
$('fcopy').onclick=()=>{if(navigator.clipboard)navigator.clipboard.writeText(myCode).then(()=>toast('Code copied'),()=>toast('Copy failed'));else toast('Code: '+myCode)};
$('fvs').onclick=sendInvite;
$('fbye').onclick=()=>{send({t:'bye'});const c=conn;conn=null;if(c)try{c.close()}catch(e){}drop('Disconnected')};
$('facc').onclick=()=>{const sd=+$('finv').dataset.seed||1;$('finv').hidden=true;send({t:'acc'});beginVersus(sd)};
$('fdec').onclick=()=>{$('finv').hidden=true;send({t:'dec'})};

show(st);   // refresh the title text
})();
