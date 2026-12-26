/* Original 3D browser presentation. Combat is still the independent 120 Hz simulation. */
'use strict';
(() => {
const G=window.GF,V=G.V3,M=G.M4;
G.CAMERA_DEFAULTS={zoom:1.85,pitch:43,yaw:18,panX:0,panY:0,mode:'duel',quality:'medium',cutaway:true,exposure:1.12};
G.normalizeCamera=raw=>{const c={...G.CAMERA_DEFAULTS};if(!raw||typeof raw!=='object')return c;for(const [key,min,max]of [['zoom',.65,3],['pitch',25,85],['yaw',-180,180],['panX',-12,12],['panY',-12,12],['exposure',.65,1.6]])if(Number.isFinite(raw[key]))c[key]=G.clamp(raw[key],min,max);if(['duel','player','arena'].includes(raw.mode))c.mode=raw.mode;if(['low','medium','high'].includes(raw.quality))c.quality=raw.quality;if(typeof raw.cutaway==='boolean')c.cutaway=raw.cutaway;return c;};
M.aim=(p,d)=>{const o=M.between(p,V.add(p,V.norm(d)),1,1);o[12]=p[0];o[13]=p[1];o[14]=p[2];return o;};
class Renderer{
 constructor(canvas){
  this.canvas=canvas;this.gpu=new G.GPU(canvas);this.shapes=new G.Shapes(this.gpu);this.tex={};for(const id of ['stone','metal','wood','cloth'])this.tex[id]=this.shapes.material(id);
  const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),gr=c.createRadialGradient(64,64,2,64,64,64);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.2,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(0,0,128,128);this.glow=this.gpu.texture(cv);
  this.camera={...G.CAMERA_DEFAULTS};this.room=new G.Room(this);this.rigs=new Map();this.target=[0,.8,0];this.eye=[10,18,18];this.vp=M.id();this.last=performance.now();this.lastTick=-1;this.frameCount=0;this.fxBuffers=[];this.fxIndex=0;
  this.overlay=document.createElement('canvas');this.overlay.id='stage-overlay';this.overlay.setAttribute('aria-hidden','true');canvas.parentElement.append(this.overlay);this.hud=this.overlay.getContext('2d');this.resize();
 }
 setCamera(raw){this.camera=G.normalizeCamera(raw);this.resize();}
 resize(){const sizes={low:[640,360],medium:[960,540],high:[1280,720]},s=sizes[this.camera.quality];if(this.canvas.width!==s[0]){this.canvas.width=s[0];this.canvas.height=s[1];}this.overlay.width=s[0];this.overlay.height=s[1];}
 part(items,shape,p,s,color,extra={}){const m=M.compose(p,extra.rot||[0,0,0],s),parent=extra.parent;items.push({mesh:this.shapes.meshes[shape],m:parent?M.mul(parent,m):m,color:[...color.slice(0,3),color[3]??1],...extra,parent:undefined});}
 segment(items,a,b,width,depth,color,extra={}){const m=M.between(a,b,width,depth);items.push({mesh:this.shapes.meshes.taper,m:extra.parent?M.mul(extra.parent,m):m,color:[...color.slice(0,3),color[3]??1],...extra,parent:undefined});}
 weapon(items,root,type,el,length){
  const metal={parent:root,tex:this.tex.metal,metal:.85},silver=[.75,.77,.73],brass=[.61,.42,.19],leather=[.17,.11,.08],color=el==='fire'?[.89,.42,.12]:el==='lightning'?[.36,.64,.88]:el==='poison'?[.48,.66,.22]:silver;
  if(type==='power')type='short';
  if(type==='chain'){
    for(let i=0;i<7;i++)this.part(items,'ring',[0,.06+i*.075,0],[.08,.08,.12],silver,{...metal,rot:[Math.PI/2,i%2*Math.PI/2,0]});
    this.weapon(items,M.mul(root,M.t(0,.55,0)),'short',el,length);return;
  }
  if(type==='twinblade'){
    this.part(items,'cylinder',[0,0,0],[.07,.58,.07],leather,metal);
    for(const sign of [-1,1])this.weapon(items,M.mul(root,M.compose([0,sign*.29,0],[0,0,sign<0?Math.PI:0],[.88,.70,.88])),'medium',el,length);
    return;
  }
  if(type==='halberd'||type==='spear'){
    this.part(items,'cylinder',[0,length*.40,0],[.065,length*1.1,.065],leather,{...metal,tex:this.tex.wood,metal:.1});
    for(const y of [-.10,.20,length*.80])this.part(items,'cylinder',[0,y,0],[.095,.10,.095],brass,metal);
    this.part(items,'blade',[0,length*.86,0],[.13,length*.25,.13],color,metal);
    if(type==='halberd'){this.part(items,'axe',[.02,length*.86,0],[.46,.47,.5],color,metal);this.part(items,'box',[0,length*.78,0],[.16,.12,.12],brass,metal);}
  }else{
    const width=type==='large'?.245:type==='medium'?.135:.105;
    this.part(items,'blade',[0,.06,0],[width,length,width],color,metal);
    this.part(items,'box',[0,.04,0],[width*2.45,.055,.075],brass,metal);
    this.part(items,'cylinder',[0,-.115,0],[.061,.25,.061],leather,{...metal,tex:this.tex.cloth,metal:0});
    for(const y of [-.20,-.14,-.08,-.02])this.part(items,'cylinder',[0,y,0],[.068,.014,.068],brass,metal);
    this.part(items,'sphere',[0,-.26,0],[.09,.09,.09],brass,metal);
    if(el!=='steel')this.part(items,'blade',[0,.08,.012],[width*.15,length*.93,.012],color.map(v=>Math.min(1,v*1.4)),{...metal,emission:.85,cast:false});
  }
 }
 dynamic(vertices){let mesh=this.fxBuffers[this.fxIndex];if(!mesh){mesh=this.gpu.mesh(vertices);this.fxBuffers.push(mesh);}else {const gl=this.gpu.gl;gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);mesh.count=vertices.length/11;}this.fxIndex++;return mesh;}
 strip(items,points,width,color,ground=false){if(points.length<2)return;const out=[];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],t=V.norm(V.sub(b,a)),n=ground?V.norm(V.cross([0,1,0],t)):[0,1,0],offset=V.mul(n,width);this.shapes.quad(out,V.sub(a,offset),V.sub(b,offset),V.add(b,offset),V.add(a,offset),ground?[0,1,0]:[0,0,1]);}items.push({mesh:this.dynamic(out),m:M.id(),color,emission:.5,cast:false,blend:true});}
 sector(items,pos,face,reach,arc,color){const out=[],a=G.world(pos);a[1]=.045;for(let i=0;i<18;i++){const x=face-arc+i/18*arc*2,y=face-arc+(i+1)/18*arc*2,p=[a[0]+Math.cos(x)*reach,.045,a[2]+Math.sin(x)*reach],q=[a[0]+Math.cos(y)*reach,.045,a[2]+Math.sin(y)*reach];this.shapes.tri(out,a,p,q,[0,1,0]);}items.push({mesh:this.dynamic(out),m:M.id(),color,emission:.5,cast:false,blend:true});}
 project(p){const m=this.vp,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15],x=(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w,y=(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w;return [(x+1)*this.canvas.width*.5,(1-y)*this.canvas.height*.5];}
 inputVector(x,y){const a=this.camera.yaw*Math.PI/180;return {x:x*Math.cos(a)+y*Math.sin(a),y:-x*Math.sin(a)+y*Math.cos(a)};}
 draw(sim){
  const now=performance.now(),dt=Math.min(.05,(now-this.last)/1000);this.last=now;this.fxIndex=0;this.frameCount++;
  if(this.sim!==sim||this.lastTick>sim.tick||this.generation!==sim.generation){this.rigs.clear();this.sim=sim;this.generation=sim.generation;}this.lastTick=sim.tick;
  const cam=this.camera,player=G.world(sim.player);let target=[0,.65,0];
  if(cam.mode==='player')target=[player[0],.65,player[2]];
  if(cam.mode==='duel'){
    const enemies=sim.enemies.filter(e=>!e.dead).sort((a,b)=>G.dist(a,sim.player)-G.dist(b,sim.player)),e=enemies[0];const other=e?G.world(e):player;
    target=[G.lerp(player[0],other[0],.43),.65,G.lerp(player[2],other[2],.43)];
  }
  target[0]+=cam.panX;target[2]+=cam.panY;this.target=V.mix(this.target,target,1-Math.exp(-dt*8));
  const yaw=cam.yaw*Math.PI/180,pitch=cam.pitch*Math.PI/180,dist=26;
  this.eye=V.add(this.target,[Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist]);
  const aspect=this.canvas.width/this.canvas.height,h=18/cam.zoom;let shake=[0,0,0];if(sim.options.shake&&sim.shake>0&&!sim.paused)shake=[Math.sin(sim.tick*3.1)*sim.shake*.018,0,Math.cos(sim.tick*4.2)*sim.shake*.018];
  const view=M.look(V.add(this.eye,shake),V.add(this.target,shake));this.vp=M.mul(M.ortho(-h*aspect/2,h*aspect/2,-h/2,h/2,.1,80),view);
  const items=[];this.room.draw(items,sim.time,cam);
  // Character instances only read simulation; presentation never alters combat.
  for(const e of [sim.player,...sim.enemies]){
    let rig=this.rigs.get(e.id);if(!rig){rig=new G.Rig(this,e,e.id!==0);this.rigs.set(e.id,rig);}
    rig.draw(items,e,sim,sim.paused?0:dt);
    if(!e.dead){const a=e.action;
      if(e.id&&sim.options.telegraphs&&a){const ev=a.events.find(x=>a.t<x.at+x.active)||a.events[a.events.length-1];if(ev&&a.t<ev.at+ev.active){const active=a.t>=ev.at,col=active?[.85,.22,.10,.22]:[.72,.44,.17,.10+.09*G.clamp(a.t/ev.at)];this.sector(items,e,a.face,ev.reach/24,ev.shape==='thrust'?.18:ev.arc,col);}}
      if(sim.options.hitboxes){const p=G.world(e);p[1]=.07;this.part(items,'ring',p,[e.radius/12,.018,e.radius/12],e.id?[.85,.25,.2,.6]:[.3,.75,.9,.6],{cast:false,emission:.6});if(a)for(const ev of a.events)if(a.t>=ev.at&&a.t<=ev.at+ev.active)this.sector(items,e,a.face,ev.reach/24,ev.shape==='thrust'?.14:ev.arc,[.2,.85,.4,.14]);}
      this.attackFX(items,e,sim);
    }
  }
  for(const f of sim.fx){const p=G.world(f),q=1-f.life/f.total;p[1]=.15;
    if(f.kind==='shockwave'){
      const rad=.4+q*26;this.part(items,'ring',p,[rad*2,.035,rad*2],[.37,.68,1,(1-q)*.75],{emission:1,cast:false});
      this.part(items,'ring',[p[0],.22,p[2]],[rad*1.85,.025,rad*1.85],[.72,.86,1,(1-q)*.3],{emission:1,cast:false});
      if(q<.35)this.part(items,'sphere',[p[0],.8,p[2]],[2.7*q,.1,2.7*q],[.5,.7,1,.13*(1-q/.35)],{emission:2,cast:false});
    }else if(f.kind==='electrified'){
      const pts=[];for(let i=0;i<9;i++)pts.push([p[0]+Math.sin(i*2.7+sim.tick*.2)*.18,.10+i*.21,p[2]+Math.cos(i*2.1)*.15]);this.strip(items,pts,.014,[.7,.85,1,(1-q)*.9]);
    }else if(f.kind==='parry'){
      for(let i=0;i<8;i++){const a=i/8*G.TAU;this.segment(items,[p[0],1.15,p[2]],[p[0]+Math.cos(a)*q*1.5,1.15+Math.sin(a)*q,p[2]],.022,.022,[1,.83,.4,(1-q)],{emission:1,cast:false});}
    }
  }
  for(const a of sim.projectiles){const p=G.world(a),points=[];for(let i=0;i<=30;i++){const ang=a.face-1.03+i/30*2.06;points.push([p[0]+Math.cos(ang)*a.radius/24,.85+Math.sin(i*.8+sim.tick*.25)*.04,p[2]+Math.sin(ang)*a.radius/24]);}
    this.strip(items,points,.14,[1,.26,.04,.26]);this.strip(items,points,.065,[1,.51,.10,.95]);this.strip(items,points,.022,[1,.91,.57,1]);
  }
  for(const q of sim.particles.slice(-120)){const p=G.world({x:q.x,y:q.y+13}),color=this.hex(q.color);p[1]=.95+Math.sin(q.life*9)*.20;this.part(items,'box',p,[.025*q.size,.045*q.size,.025*q.size],[...color,Math.min(1,q.life*4)],{emission:1,cast:false});}
  this.gpu.render(items,this.vp,this.eye,{shadows:cam.quality!=='low',exposure:cam.exposure});this.drawHUD(sim);
 }
 attackFX(items,e,sim){const a=e.action;if(!a||a.kind==='dodge'||a.kind==='riposte'||a.style==='throw'||a.style==='shockwave'||e.weapon==='unarmed')return;
  for(const ev of a.events){if(a.t<ev.at||a.t>ev.at+ev.active+.07)continue;
    const p=G.world(e),q=G.clamp((a.t-ev.at)/ev.active),alpha=(1-G.clamp((a.t-ev.at-ev.active)/.07))*.55;
    if(ev.shape==='thrust'){const d=G.vec(a.face,ev.reach/24),pts=[[p[0],1.08,p[2]],[p[0]+d.x*q,1.08,p[2]+d.y*q]];this.strip(items,pts,.04,[.86,.81,.67,alpha]);continue;}
    const radius=ev.reach/24,angle=a.style==='orbit'?a.face-Math.PI+q*G.TAU:a.face+1.5-q*3.0;
    const points=[];for(let i=0;i<=14;i++){const theta=angle-.65+i/14*.65;points.push([p[0]+Math.cos(theta)*radius,1.04,p[2]+Math.sin(theta)*radius]);}
    const color=e.id?[.71,.64,.48]:e.element==='fire'?[1,.48,.12]:e.element==='poison'?[.58,.8,.24]:[.76,.73,.9];this.strip(items,points,.045,[...color,alpha]);
  }
 }
 drawHUD(s){const c=this.hud,W=this.canvas.width,H=this.canvas.height,scale=W/960;c.clearRect(0,0,W,H);const vignette=c.createRadialGradient(W*.5,H*.48,H*.2,W*.5,H*.5,W*.65);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(3,7,12,.48)');c.fillStyle=vignette;c.fillRect(0,0,W,H);c.save();c.scale(scale,scale);
  c.fillStyle='rgba(12,15,17,.68)';c.fillRect(17,15,184,49);c.font='9px monospace';c.fillStyle='#d6c7a4';c.fillText('V I T A L I T Y',26,28);
  c.fillStyle='#322729';c.fillRect(26,34,162,8);c.fillStyle='#ac6852';c.fillRect(26,34,162*s.player.hp/3,8);
  c.fillStyle='#27302a';c.fillRect(26,47,162,5);c.fillStyle='#a0ad79';c.fillRect(26,47,162*s.player.stamina/100,5);
  c.textAlign='right';c.fillStyle='#cfc4a9';c.font='12px Georgia';c.fillText('THE LANTERN VAULT',936,28);c.font='8px monospace';c.fillStyle='#8e9791';c.fillText('CHAMBER 01 / ARTICULATED STUDY',936,42);c.restore();
  for(const e of s.enemies){if(e.dead)continue;const p=G.world(e);p[1]=2.15;const [x,y]=this.project(p);if(x<0||x>W||y<12||y>H)continue;
    c.fillStyle='rgba(10,13,16,.9)';c.fillRect(x-17*scale,y,34*scale,5*scale);c.fillStyle=e.parried>0?'#e4c776':'#ac7260';c.fillRect(x-16*scale,y+scale,32*scale*e.hp/100,3*scale);
    const state=e.hookedBy?'HOOKED':e.parried>0?'PARRY / LMB':e.stun>.15?'STAGGER':e.action&&e.action.t<e.action.wind?'WIND-UP':'';
    if(state){c.font=`${8*scale}px monospace`;c.textAlign='center';c.fillStyle='#e4c886';c.fillText(state,x,y-5*scale);}
  }
  if(s.toastTime>0&&s.toast){c.font=`${11*scale}px monospace`;c.textAlign='center';const w=c.measureText(s.toast).width;c.fillStyle='rgba(12,16,19,.80)';c.fillRect((W-w)/2-13*scale,H-40*scale,w+26*scale,23*scale);c.fillStyle='#d5c19c';c.fillText(s.toast,W/2,H-24*scale);}
  if(s.status==='defeat'||s.status==='clear'||s.paused){const title=s.paused?'PAUSED':s.status==='defeat'?'FALLEN':'CHAMBER CLEAR';c.textAlign='center';c.font=`${27*scale}px Georgia`;c.fillStyle='rgba(8,12,15,.7)';c.fillRect(W*.27,H*.39,W*.46,H*.19);c.fillStyle=s.status==='defeat'?'#c58570':'#e0d3af';c.fillText(title,W/2,H*.48);c.font=`${10*scale}px monospace`;c.fillStyle='#a2aba7';c.fillText(s.paused?'P / resume combat':'R / restart encounter',W/2,H*.53);}
 }
 hex(str){if(!str||str[0]!=='#')return [1,.7,.3];const s=str.length===4?str.slice(1).split('').map(c=>c+c).join(''):str.slice(1);return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);}
 // Canvas glyphs are used only in the small equipment inspector, never as character art.
 rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
 line(c,pts,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();}
 weaponGlyph(c,p,a,type,el,L){c.save();c.translate(p.x,p.y);c.rotate(a);c.strokeStyle='#85623b';c.lineWidth=4;c.beginPath();c.moveTo(-8,0);c.lineTo(3,0);c.stroke();c.fillStyle='#a48b57';c.fillRect(1,-5,2,10);c.fillStyle=G.COLORS[el]||'#bbc7c6';c.beginPath();c.moveTo(4,-2.5);c.lineTo(L-5,-2.5);c.lineTo(L,0);c.lineTo(L-5,2.5);c.lineTo(4,2.5);c.closePath();c.fill();if(type==='halberd'||type==='spear'){c.strokeStyle='#896b44';c.lineWidth=2;c.beginPath();c.moveTo(-24,0);c.lineTo(3,0);c.stroke();}if(type==='twinblade'){c.rotate(Math.PI);c.fillRect(8,-2,L-8,4);}c.restore();}
}
G.Renderer=Renderer;
})();
