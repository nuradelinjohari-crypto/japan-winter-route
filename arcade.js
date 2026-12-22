
/* Dependency-free, low-resolution perspective renderer. Decorative only. */
(()=>{
const root=document.documentElement,button=document.querySelector('.arcade-switch'),bg=document.querySelector('#arcade-city'),hero=document.querySelector('#arcade-stage'),hud=document.querySelector('#arcade-level');
if(!button||!bg||!hero)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let style='arcade',frame=0;
try{style=localStorage.getItem('kansai-theme')||'arcade'}catch{}
const zone=()=>{const d=Number(location.hash.match(/^#dec-(\d+)$/)?.[1])||20;return {day:d,name:d<23?'KINOSAKI':d<26?'KOBE':'OSAKA',jp:d<23?'城崎':d<26?'神戸':'大阪',level:d<23?1:d<26?2:3}};
const sky=['#181a3f','#211c49','#301b4b'];
function paint(c,isHero){
 const W=isHero?352:256,H=isHero?202:256;
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const x=c.getContext('2d');if(!x)return;x.imageSmoothingEnabled=false;
 const {level}=zone(), offset=reduced.matches?0:Math.min(scrollY/160,4);
 const rect=(x0,y,w,h,color)=>{x.fillStyle=color;x.fillRect(Math.round(x0),Math.round(y),Math.round(w),Math.round(h))};
 const poly=(p,color)=>{x.fillStyle=color;x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(Math.round(a),Math.round(b)):x.moveTo(Math.round(a),Math.round(b)));x.closePath();x.fill()};
 const horizon=H*.42,cx=W*.5+(isHero?0:Math.round(offset));
 rect(0,0,W,H,sky[level-1]);
 // Pixel moon and tiered dusk sky.
 for(let i=0;i<5;i++)rect(0,horizon-35+i*7,W,7,['#29234d','#473057','#673653','#944555','#bc6562'][i]);
 const moonX=Math.round(W*.70),moonY=H*.17;
 for(let a=-15;a<=15;a++){const s=Math.floor(Math.sqrt(225-a*a));rect(moonX-s,moonY+a,s*2+1,1,'#ffd683')}
 for(let i=0;i<24;i++)rect((i*73+13)%W,(i*19+3)%Math.round(horizon-20),1+(i%3===0),1,'#b9abdd');
 poly([[0,horizon],[W*.2,horizon-30],[W*.34,horizon-11],[W*.51,horizon-37],[W*.65,horizon-16],[W*.82,horizon-27],[W,horizon]],'#293354');
 rect(0,horizon,W,H-horizon,'#202b48');
 // Projection of 3-D world points: x across street, y elevation, z depth.
 const project=(a,y,z)=>{const f=(W*.67)/(z+1.4);return [cx+a*f,horizon+(1.55-y)*f]};
 poly([project(-2.6,0,38),project(2.6,0,38),project(2.6,0,0),project(-2.6,0,0)],'#353b5c');
 for(let i=25;i>=0;i--){
 const z=i*1.7+.25;const l=project(-1.8,0,z),r=project(1.8,0,z);
 poly([l,r,project(1.8,0,z+.07),project(-1.8,0,z+.07)],i%2?'#454266':'#63506b');
 }
 for(const side of [-1,1]){
 poly([project(side*2,0,38),project(side*2.55,0,38),project(side*2.55,0,0),project(side*2,0,0)],'#6e516b');
 }
 function house(side,z,h,w,depth,i){
 const inner=side*2.55,outer=side*(2.55+w),near=z,far=z+depth;
 const q=(a,y,b)=>project(a,y,b);
 const face=i%3===0?'#522c50':i%3===1?'#41385f':'#35486a';
 const sideColor=i%2?'#222b49':'#343050';
 poly([q(inner,0,far),q(inner,h,far),q(inner,h,near),q(inner,0,near)],sideColor);
 poly([q(inner,0,near),q(inner,h,near),q(outer,h,near),q(outer,0,near)],face);
 const roofY=h+.23;
 // Facing the street: glow of upper-storey windows and ground-floor shopfronts.
 for(let yy=.45;yy<h-.2;yy+=.78){for(let zz=near+.18;zz<far-.25;zz+=.67){const k=inner-side*.012;const warm=(Math.round(zz*7+yy*4)+i)%4!==0;poly([q(k,yy,zz),q(k,yy+.48,zz),q(k,yy+.48,zz+.43),q(k,yy,zz+.43)],warm?(yy<1?'#e79e63':'#ffcd84'):'#515c83');if(warm&&yy>.7){poly([q(k,yy+.20,zz),q(k,yy+.25,zz),q(k,yy+.25,zz+.43),q(k,yy+.20,zz+.43)],'#574060');}}}
 // An awning and lantern at alternating entrances.
 if(i%2===0){const k=inner-side*.38;poly([q(inner,1.35,near+.05),q(k,1.22,near+.05),q(k,1.22,near+1.55),q(inner,1.35,near+1.55)],i%3?'#943b64':'#327b83');const lamp=q(k,1.03,near+.45);const s=Math.max(2,Math.round(W*.67/(near+1.4)*.12));rect(lamp[0]-s/2,lamp[1],s,s*1.25,'#ff9b55');rect(lamp[0]-s/2,lamp[1]+s*.26,s,s*.55,'#ffd78b');}
 if(level===1||i%3===0){
 poly([q(inner-.13*side,h,near-.15),q((inner+outer)/2,roofY+.38,near-.15),q(outer+.13*side,h,near-.15)],'#241f3a');
 poly([q(inner-.13*side,h,near-.15),q((inner+outer)/2,roofY+.38,near-.15),q((inner+outer)/2,roofY+.38,far),q(inner-.13*side,h,far)],'#4e4b72');
 }else{
 poly([q(inner,h,near),q(outer,h,near),q(outer,h,far),q(inner,h,far)],'#665478');
 }
 for(let yy=.55;yy<h-.15;yy+=.78){
 for(let a=.32;a<w-.13;a+=.62){
 const ax=inner+side*a;
 poly([q(ax,yy,near-.012),q(ax+side*.36,yy,near-.012),q(ax+side*.36,yy+.43,near-.012),q(ax,yy+.43,near-.012)],(i+Math.round(yy*7+a*5))%4===0?'#674d79':'#ffc278');
 }
 }
 const signX=inner+side*.15, signY=Math.min(h-.28,1.98), p=q(signX,signY,near-.03);
 const f=W*.67/(near+1.4);
 const sw=Math.max(2,Math.round(f*.42)),sh=Math.max(5,Math.round(f*.75));
 rect(p[0]-sw/2,p[1],sw,sh,i%2?'#e75170':'#46c9bb');
 if(sw>=8&&sh>=13){x.fillStyle='#fff3bb';x.font=Math.max(6,Math.min(14,Math.round(sw*.8)))+'px monospace';x.textAlign='center';const labels=level===1?['湯','宿','茶']:level===2?['港','食','店']:['街','飯','店'];x.fillText(labels[i%3],Math.round(p[0]),Math.round(p[1]+sh*.65));}
 }
 for(let i=12;i>=0;i--){
 const z=i*2.1+.35;
 for(const side of [-1,1]){
 const h=(level===1?2.6:3.6)+((i*7+(side+1)*2)%4)*.55;
 house(side,z,h,1.9+(i%3)*.3,2.07,i+(side===1?1:0));
 }
 }
 // Crosswalk and kerb lights add the characteristic arcade street depth.
 for(let j=0;j<6;j++){const a=-1.6+j*.57;poly([project(a,0,1.35),project(a+.34,0,1.35),project(a+.34,0,1.70),project(a,0,1.70)],'#bc9eb5');}
 // Original arcade traveler sprites.
 if(isHero){
 const sprite=(px,py,flip,coat)=>{
 rect(px-4,py+20,19,3,'#151b35');
 rect(px+2,py,9,8,'#f6be87');rect(px+1,py-2,11,4,'#24223a');
 rect(px,py+8,12,11,coat);rect(px-3,py+10,4,8,coat);rect(px+12,py+9,4,6,coat);
 rect(px+1,py+19,4,5,'#17223c');rect(px+8,py+19,4,5,'#17223c');
 rect(px+flip*9,py+9,5,3,'#f6be87');
 rect(px+2,py+3,2,2,'#402638');rect(px+10,py+3,2,2,'#402638');
 };
 sprite(W*.42,H-40,1,'#e75268');sprite(W*.56,H-40,-1,'#67d9c5');
 rect(12,12,122,18,'#171935');x.font='bold 10px monospace';x.textAlign='left';x.fillStyle='#ffdc84';x.fillText('KANSAI / STAGE 0'+level,17,24);
 rect(W-61,12,49,18,'#171935');x.fillStyle='#9cf8d9';x.fillText('冬 '+zone().jp,W-57,24);
 }
 if(!isHero)rect(0,0,W,H,'#11172d55');
}
function render(){frame=0;if(!root.classList.contains('arcade'))return;paint(bg,false);paint(hero,true);if(hud){const d=zone();hud.textContent='[ STAGE 0'+d.level+' ]  '+d.name+' / DEC '+d.day}}
function queue(){if(!frame)frame=requestAnimationFrame(render)}
function set(theme){style=theme==='journal'?'journal':'arcade';root.classList.toggle('arcade',style==='arcade');button.textContent=style==='arcade'?'Journal style':'Arcade style';button.setAttribute('aria-pressed',String(style==='arcade'));try{localStorage.setItem('kansai-theme',style)}catch{}queue()}
button.addEventListener('click',()=>set(style==='arcade'?'journal':'arcade'));
addEventListener('hashchange',queue);addEventListener('resize',queue);addEventListener('scroll',()=>{if(!reduced.matches&&root.classList.contains('arcade'))queue()},{passive:true});
set(style);
})();
