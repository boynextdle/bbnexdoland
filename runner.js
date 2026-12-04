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
#ragain,#rres{background:var(--ac);color:var(--acink)}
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
let rp={y:0,vy:0,n:0,duck:false},ro=[],ri=[],rk=[],rs=0,rd=0,rb=6,re=0,rn=0,rf=0,rv=0,rg=0,rcd=3,rban=0,rOverAt=0,wantDuck=false;
const rt={dbl:0,fire:0,dj:0};
const isRun=()=>st==='rcount'||st==='run'||st==='rpause'||st==='rover';
function resetRun(){rp={y:0,vy:0,n:0,duck:false};ro=[];ri=[];rk=[];rs=0;rd=0;rb=6;re=0;rn=420;rf=0;rv=0;rt.dbl=rt.fire=rt.dj=0;rg=0;rban=0}
function startRun(){if(!pet)return;resetRun();rcd=3;ti=pet.id;show('rcount')}
const maxJ=()=>rt.dj>0?2:1;
function jump(air){rp.vy=air?12:13.5;rp.n++;sfx(600+rp.n*140,.09)}
function press(){if(st!=='run')return;if(rp.y<=0){rp.n=0;jump()}else if(rp.n<maxJ())jump(1);else rf=8}
function rPause(){if(st==='run'){wantDuck=false;saveH();show('rpause')}}
function grab(k){if(k==='dbl')rt.dbl=5;if(k==='dj')rt.dj=5;if(k==='fire'){rt.fire=2;rv=2.6}sfx(880,.15)}
function spawn(){
  const th=TH[ti];
  if(rs>100&&Math.random()<.35)ro.push({bird:1,col:th.fc,x:W+40,y:GY-142,w:96,h:96});   // big bird: bottom GY-46, top GY-142 (a single jump cannot clear it)
  else{
    const s=rspr(th.sh,th.oc),w=s.width*OS,h=s.height*OS,n=Math.random()<.25?2:1;
    for(let i=0;i<n;i++)ro.push({s,x:W+30+i*(w+4),y:GY-h,w,h});
  }
  const gap=rb*40+190+Math.random()*220;rn=gap;
  const mx=W+30+gap/2;
  if(Math.random()<.5){for(let i=0;i<4;i++)rk.push({x:mx-54+i*36,y:GY-52})}
  else{for(let i=0;i<5;i++)rk.push({x:mx-72+i*36,y:GY-60-Math.round(Math.sin(Math.PI*i/4)*80)})}
  if(Math.random()<.65)ri.push({k:KINDS[Math.floor(Math.random()*3)],x:W+30+gap*.78,y:Math.random()<.5?GY-70:GY-175});   // 65% item drop per gap, no timer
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
  $('rhud').hidden=!(s==='run'||s==='rcount');$('rpause').hidden=s!=='rpause';$('rover').hidden=s!=='rover';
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
$('rquit').onclick=()=>{wantDuck=false;show('home')};
$('ragain').onclick=startRun;
$('rhome').onclick=()=>show('home');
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
show(st);   // refresh the title text
})();
