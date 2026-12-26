/* Two original room kits with identical existing movement bounds. All ornaments are nonblocking. */
'use strict';
(() => {
const G=window.GF,M=G.M4;
G.world=p=>[(p.x-320)/24,0,(p.y-200)/24];
class Room{
 constructor(renderer){this.r=renderer;this.batches={};this.lamps=[];this.seed=411;this.build();}
 rand(){this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296;}
 item(material,shape,pos,scale,color,rot=[0,0,0],side='floor'){
  (this.batches[side+':'+material]??=[]).push({shape,m:M.compose(pos,rot,scale),color,uvScale:1});
 }
 box(mat,pos,size,col,rot=[0,0,0],side='floor'){this.item(mat,'box',pos,size,col,rot,side);}
 build(){const r=this.r,b=G.BOUNDS,X=(b.r-b.l)/48,Z=(b.b-b.t)/48,ash=G.ART.id==='minimal';
  const stone=ash?[.16,.18,.22]:[.51,.48,.40],base=ash?[.085,.095,.12]:[.19,.25,.27],edge=ash?[.30,.32,.35]:[.30,.55,.55],metal=ash?[.42,.44,.45]:[.68,.47,.24];
  const surface=ash?'flat':'stone',hard=ash?'flat':'metal',accent=ash?[.66,.065,.09]:[.95,.56,.16];
  this.box(surface,[0,-.28,0],[X*2+.8,.48,Z*2+.8],base);
  // Tiling is deterministic, planar and shared in extent, but uses different modular patterns.
  const nx=ash?7:14,nz=ash?5:10,dx=2*X/nx,dz=2*Z/nz;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    let x=-X+(i+.5)*dx,z=-Z+(j+.5)*dz;
    const q=ash?.91+this.rand()*.13:.84+this.rand()*.28;
    const c=stone.map(v=>v*q);
    if(!ash&&(i===0||i===nx-1||j===0||j===nz-1))for(let k=0;k<3;k++)c[k]=edge[k]*q;
    this.box(surface,[x,-.064,z],[dx-(ash?.025:.055),.125,dz-(ash?.025:.055)],c);
  }
  // Thin, flat dueling circle and corner markings. No new collisions or reach changes.
  const ring=(radius,w,y,color,material='flat',count=48)=>{for(let i=0;i<count;i++){const a=2*Math.PI*i/count;this.box(material,[Math.cos(a)*radius,y,Math.sin(a)*radius],[w,.012,2*Math.PI*radius/count*1.03],color,[0,-a,0]);}};
  if(ash){
    ring(3.03,.035,.013,[.37,.39,.42]);ring(3.20,.025,.014,[.26,.28,.31]);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;this.box('flat',[Math.cos(a)*3.12,.018,Math.sin(a)*3.12],[.35,.012,.12],[.74,.75,.71],[0,-a,0]);}
    for(const s of [-1,1]){this.box('glow',[s*(X-.17),.018,0],[.024,.008,2*Z-.5],accent);this.box('flat',[0,.018,s*(Z-.2)],[2*X-.6,.008,.028],[.40,.42,.45]);}
  }else{
    ring(2.95,.095,.014,edge,'flat');ring(3.13,.040,.015,metal,'flat');
    for(let i=0;i<8;i++){const a=i*Math.PI/4;this.box('flat',[Math.cos(a)*3.06,.022,Math.sin(a)*3.06],[.20,.015,.20],metal,[0,-a+Math.PI/4,0]);}
    for(const s of [-1,1]){this.box(hard,[s*(X-.15),.022,0],[.045,.018,2*Z-.5],metal);this.box(hard,[0,.022,s*(Z-.15)],[2*X-.5,.018,.045],metal);}
    for(const x of [-4,4])for(const z of [-3.2,3.2]){this.box('flat',[x,.015,z],[.4,.01,.4],edge,[0,Math.PI/4,0]);this.box('flat',[x,.024,z],[.17,.01,.17],metal,[0,Math.PI/4,0]);}
  }
  for(const side of ['north','south','east','west']){
    const ns=side==='north'||side==='south',sign=side==='north'||side==='west'?-1:1,L=ns?X:Z;
    const loc=(d,y,depth=0)=>ns?[d,y,sign*(Z+.30+depth)]:[sign*(X+.30+depth),y,d];
    const sz=(w,h,d)=>ns?[w,h,d]:[d,h,w];
    const add=(mat,d,y,w,h,th,col,depth=0)=>this.box(mat,loc(d,y,depth),sz(w,h,th),col,[0,0,0],side);
    const wall=ash?[.11,.12,.16]:[.36,.43,.42];
    const count=ash?5:12,wide=2*L/count;
    for(let j=0;j<(ash?1:4);j++)for(let i=0;i<count;i++){
      const d=-L+(i+.5)*wide;if(side==='north'&&Math.abs(d)<1.45)continue;
      const h=ash?3.05:.70;add(surface,d,ash?1.49:.36+j*.72,wide-.035,h,.55,wall.map(v=>v*(.88+this.rand()*.23)));
    }
    add(surface,0,.14,2*L+.3,.28,.72,base);
    add(surface,0,3.0,2*L+.3,.18,.76,ash?[.24,.25,.29]:edge);
    for(const d of [-L+.65,-L*.47,L*.47,L-.65]){
      if(ash){
        add('flat',d,1.55,.40,2.92,.78,[.25,.27,.31]);add('flat',d,1.56,.19,2.62,.84,[.095,.10,.13]);
        if(side==='north')add('glow',d,1.52,.045,1.75,.88,accent);
      }else{
        add(surface,d,.20,.78,.40,.87,edge);add(surface,d,1.65,.51,2.68,.75,stone);
        add(hard,d,.52,.65,.13,.85,metal);add(hard,d,2.73,.65,.13,.85,metal);add(surface,d,2.96,.80,.34,.89,edge);
      }
    }
  }
  // Far wall's gate: two different silhouettes. Use the same open passage motif.
  const z=-Z-.24;
  if(ash){
    this.box('flat',[0,1.43,z-.07],[2.50,2.83,.48],[.05,.057,.08],[0,0,0],'north');
    for(const s of [-1,1]){this.box('flat',[s*1.34,1.43,z],[.33,2.85,.80],[.31,.33,.37],[0,0,0],'north');this.box('flat',[s*.69,3.0,z],[.28,1.65,.80],[.40,.42,.45],[0,0,-s*.82],'north');}
    this.item('glow','diamond',[0,2.44,z+.41],[.22,.40,.045],accent,[0,0,0],'north');
  }else{
    this.box(surface,[0,1.30,z-.1],[2.7,2.6,.55],[.17,.22,.24],[0,0,0],'north');
    for(const x of [-1.51,1.51])this.box(surface,[x,1.35,z],[.42,2.7,.85],stone,[0,0,0],'north');
    for(let i=0;i<11;i++){const a=i*Math.PI/10;this.box(surface,[Math.cos(a)*1.51,2.6+Math.sin(a)*.72,z],[.39,.34,.85],edge,[0,0,a-Math.PI/2],'north');}
    for(let x=-1.2;x<1.3;x+=.29)this.box(hard,[x,1.25,z+.23],[.065,2.35,.09],metal,[0,0,0],'north');
    this.box(hard,[0,1.73,z+.23],[2.55,.09,.14],metal,[0,0,0],'north');
    for(const x of [-3.5,3.5]){
      this.box('flat',[x,1.70,z+.31],[.76,1.45,.045],[.16,.32,.38],[0,0,0],'north');
      this.item('flat','diamond',[x,1.8,z+.36],[.32,.56,.05],metal,[0,0,0],'north');
      this.box(hard,[x,2.47,z+.38],[1.04,.08,.10],metal,[0,0,0],'north');
    }
  }
  // Luminous fixtures near the arena boundary, outside traversable bounds.
  for(const x of [-X-.14,X+.14])for(const zz of [-Z-.14,Z+.14]){
    this.box(hard,[x,.43,zz],[.18,.86,.18],ash?[.22,.24,.27]:metal);
    this.box(hard,[x,.87,zz],[.37,.13,.37],ash?[.28,.30,.34]:metal);
    this.lamps.push([x,1.08,zz]);
  }
  this.groups=[];
  for(const [key,entries] of Object.entries(this.batches)){
    const [side,material]=key.split(':');this.groups.push({side,material,mesh:r.shapes.batch(entries),m:M.id(),color:[1,1,1,1],tex:r.tex[material]||r.gpu.white,metal:material==='metal'?.45:0,emission:material==='glow'?.85:0,cast:material!=='glow'});
  }
  this.batches=null;
 }
 draw(items,time,camera){
  const yaw=camera.yaw*Math.PI/180,ash=G.ART.id==='minimal';
  for(const d of this.groups){if(camera.cutaway&&((d.side==='south'&&Math.cos(yaw)>.1)||(d.side==='north'&&Math.cos(yaw)<-.1)||(d.side==='east'&&Math.sin(yaw)>.1)||(d.side==='west'&&Math.sin(yaw)<-.1)))continue;items.push(d);}
  for(const [i,p] of this.lamps.entries()){
    const f=1+Math.sin(time*5+i)*.04,col=ash?[.92,.10,.14]:[1,.60,.17];
    this.r.part(items,ash?'diamond':'sphere',p,ash?[.12,.28,.12]:[.18,.28*f,.18],col,{emission:1.6,cast:false});
    this.r.part(items,'plane',p,[.85,.85,1],[...col,.14],{tex:this.r.glow,emission:.9,cast:false,blend:true,rot:[-camera.pitch*Math.PI/180,camera.yaw*Math.PI/180,0]});
  }
 }
}
G.Room=Room;
})();
