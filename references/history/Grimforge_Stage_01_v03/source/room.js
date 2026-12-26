/* Lantern Vault: modular original stonework, gate, cages, lanterns and floor grate. */
'use strict';
(() => {
const G=window.GF,M=G.M4;
G.world=p=>[(p.x-320)/24,0,(p.y-200)/24];
class Room{
 constructor(renderer){this.r=renderer;this.batches={};this.lamps=[];this.seed=4107;this.build();}
 rand(){this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296;}
 item(material,shape,pos,scale,color,rot=[0,0,0],side='floor'){const key=side+':'+material;(this.batches[key]??=[]).push({shape,m:M.compose(pos,rot,scale),color,uvScale:shape==='box'?1:2});}
 box(mat,pos,size,col,rot,side){this.item(mat,'box',pos,size,col,rot,side);}
 build(){const r=this.r,b=G.BOUNDS;this.x=(b.r-b.l)/48;this.z=(b.b-b.t)/48;
  const X=this.x,Z=this.z,stone=[.54,.54,.51],iron=[.24,.24,.23],bronze=[.52,.33,.16];
  this.box('stone',[0,-.33,0],[2*X+.9,.58,2*Z+.9],[.17,.18,.19]);
  for(let z=-Z+.43,row=0;z<Z;z+=.88,row++)for(let x=-X+.48-(row%2)*.5;x<X;x+=1.05){
    if(Math.abs(x)<1.6&&Math.abs(z)<1.3)continue;
    const v=.85+this.rand()*.25;this.box('stone',[Math.max(-X+.22,x),-.065+this.rand()*.022,z],[.99,.16,.82],stone.map(c=>c*v),[0,(this.rand()-.5)*.018,0]);
    if(this.rand()<0){const t=.18+this.rand()*.23;this.box('stone',[x+.1,.025,z-.1],[t,.012,t*.5],[.25,.28,.24],[0,this.rand()*6,0]);}
  }
  for(let i=0;i<38;i++){let x=(this.rand()-.5)*2*(X-.5),z=(this.rand()-.5)*2*(Z-.5),angle=this.rand()*6.28;for(let j=0;j<3;j++){const len=.12+this.rand()*.3;this.box('stone',[x,.027,z],[len,.005,.012],[.13,.15,.16],[0,angle,0]);x+=Math.cos(angle)*len*.75;z-=Math.sin(angle)*len*.75;angle+=(this.rand()-.5);}}
  // Recessed iron grate; all surfaces are flat and traversable.
  this.box('stone',[0,-.11,0],[3.5,.15,2.7],[.14,.12,.10]);this.box('ember',[0,-.13,0],[3.0,.03,2.2],[.30,.10,.025]);
  for(const x of [-1.65,1.65])this.box('metal',[x,.035,0],[.12,.08,2.6],bronze);
  for(const z of [-1.25,1.25])this.box('metal',[0,.035,z],[3.4,.08,.12],bronze);
  for(let x=-1.45;x<1.5;x+=.22)this.box('metal',[x,.015,0],[.055,.07,2.45],iron);
  for(let z=-1.1;z<1.2;z+=.34)this.box('metal',[0,.005,z],[3,.06,.045],bronze.map(x=>x*.7));
  for(const s of [-1,1]){
    this.box('stone',[0,.02,s*(Z-.12)],[2*X,.15,.3],[.43,.40,.33]);this.box('metal',[0,.105,s*(Z-.12)],[2*X-.5,.012,.025],bronze);
    this.box('stone',[s*(X-.12),.02,0],[.3,.15,2*Z],[.43,.40,.33]);this.box('metal',[s*(X-.12),.105,0],[.025,.012,2*Z-.5],bronze);
  }
  for(const side of ['north','south','west','east']){
    const ns=side==='north'||side==='south',sign=side==='north'||side==='west'?-1:1,len=ns?X:Z;
    for(let row=0;row<6;row++)for(let k=-len+.5;k<len;k+=1.1){if(side==='north'&&Math.abs(k)<2)continue;
      const d=k+(row%2)*.28,col=[.31,.34,.36].map(v=>v*(.8+this.rand()*.3));
      this.box('stone',ns?[d,.25+row*.49,sign*(Z+.33)]:[sign*(X+.33),.25+row*.49,d],ns?[1.07,.46,.7]:[.7,.46,1.07],col,[0,0,0],side);
    }
    this.box('stone',ns?[0,3.03,sign*(Z+.32)]:[sign*(X+.32),3.03,0],ns?[2*X+.8,.18,.95]:[.95,.18,2*Z+.8],[.4,.4,.38],[0,0,0],side);
  }
  // Gate and stairs recede behind the far wall.
  for(let i=0;i<6;i++)this.box('stone',[0,.12+i*.18,-Z-.35-i*.4],[3.7,.26,.43],[.36+i*.012,.37+i*.012,.36],[0,0,0],'north');
  for(let x=-1.65;x<=1.7;x+=.29)this.box('metal',[x,2.0,-Z-.3],[.045,2.8,.09],[.22,.22,.2],[0,0,0],'north');
  for(const y of [1,1.65,2.55,3.2])this.box('metal',[0,y,-Z-.3],[3.6,.065,.1],bronze.map(v=>v*.55),[0,0,0],'north');
  for(const x of [-2.1,2.1])this.box('stone',[x,1.65,-Z-.25],[.55,3.35,.9],[.4,.4,.37],[0,0,0],'north');
  for(let i=0;i<13;i++){const a=i/12*Math.PI;this.box('stone',[Math.cos(a)*2.05,3.03+Math.sin(a)*.9,-Z-.26],[.53,.4,.9],[.43,.41,.36],[0,0,a-Math.PI/2],'north');}
  // Columns and broken fluted pedestals.
  for(const x of [-X+.7,-X+4.0,X-4.0,X-.7])for(const z of [-Z+.15,Z-.15]){
    const side=z>0?'south':'north';this.box('stone',[x,.15,z],[1.05,.3,1.0],[.31,.32,.31],[0,0,0],side);
    for(let y=.48;y<3.2;y+=.45)this.box('stone',[x,y,z],[.73,.41,.75],[.30+this.rand()*.07,.33,.34],[0,this.rand()*.02,0],side);
    this.box('stone',[x,3.4,z],[1.03,.25,1.01],[.42,.41,.37],[0,0,0],side);
  }
  // Iron cages and weathered timber frames along the back wall.
  for(const x of [-6.5,6.5]){
    const z=-Z+1.0;this.box('wood',[x,.14,z],[2,.22,1.25],[.38,.25,.14],[0,0,0],'north');
    for(const dx of [-.9,.9])for(const dz of [-.5,.5])this.box('metal',[x+dx,1.3,z+dz],[.075,2.5,.075],bronze,[0,0,0],'north');
    for(let dx=-.8;dx<.9;dx+=.23)this.box('metal',[x+dx,1.35,z+.5],[.028,2.35,.045],iron,[0,0,0],'north');
    for(const y of [.35,1.1,2.45])this.box('metal',[x,y,z+.5],[1.9,.065,.07],bronze,[0,0,0],'north');
    for(const dx of [-.9,.9])this.box('wood',[x+dx,1.35,z-.4],[.16,2.7,.15],[.34,.24,.15],[0,0,.12*Math.sign(x)],'north');
    this.box('wood',[x,1.3,z-.5],[.17,2.8,.13],[.31,.22,.14],[0,0,.57],'north');
  }
  // Sparse perimeter rubble stays outside the movement boundary.
  for(let i=0;i<42;i++){const side=i%2?-1:1,x=side*(X+.3+this.rand()*.8),z=(this.rand()-.5)*(2*Z),s=.2+this.rand()*.55;this.box('stone',[x,.10,z],[s,.14+this.rand()*.3,s*.7],[.29,.31,.32],[.1,this.rand()*5,.1]);}
  for(const x of [-X-.15,X+.15])for(const z of [-Z+2,Z-2]){
    this.box('metal',[x,.7,z],[.10,1.4,.1],[.25,.22,.17]);this.box('metal',[x,1.35,z],[.38,.13,.38],bronze);
    this.lamps.push([x,1.52,z]);
  }
  // Central lantern, separate metal housing and luminous core.
  const lx=-.5,lz=-1.7;for(let y=3.3;y<5.3;y+=.13)this.item('metal','ring',[lx,y,lz],[.09,.13,.09],[.46,.32,.15],[Math.PI/2,Math.floor(y*10)%2*Math.PI/2,0]);
  this.box('metal',[lx,3.18,lz],[.44,.12,.44],[.56,.36,.13]);this.box('metal',[lx,2.65,lz],[.36,.1,.36],[.56,.36,.13]);
  for(const dx of [-.16,.16])for(const dz of [-.16,.16])this.box('metal',[lx+dx,2.91,lz+dz],[.035,.55,.035],bronze);
  this.lamps.push([lx,2.91,lz]);
  this.groups=[];for(const [key,entries]of Object.entries(this.batches)){const [side,material]=key.split(':');this.groups.push({side,mesh:r.shapes.batch(entries),m:M.id(),color:[1,1,1,1],tex:r.tex[material]||r.tex.stone,metal:material==='metal'?.6:0,emission:material==='ember'?.7:0,cast:material!=='ember'});}this.batches=null;
 }
 draw(items,time,camera){
  const yaw=camera.yaw*Math.PI/180;
  for(const d of this.groups){if(camera.cutaway&&((d.side==='south'&&Math.cos(yaw)>.1)||(d.side==='north'&&Math.cos(yaw)<-.1)||(d.side==='east'&&Math.sin(yaw)>.1)||(d.side==='west'&&Math.sin(yaw)<-.1)))continue;items.push(d);}
  for(const [i,p]of this.lamps.entries()){
    const f=1+Math.sin(time*7+i*1.8)*.09;this.r.part(items,'sphere',p,[.15,.32*f,.15],[1,.46,.06],{emission:1.8,cast:false});
    this.r.part(items,'sphere',[p[0],p[1]-.01,p[2]],[.09,.22*f,.09],[1,.83,.31],{emission:2,cast:false});
    this.r.part(items,'plane',p,[1.55,1.55,1],[1,.47,.07,.13],{tex:this.r.glow,emission:1.2,cast:false,blend:true,rot:[-camera.pitch*Math.PI/180,camera.yaw*Math.PI/180,0]});
  }
 }
}
G.Room=Room;
})();
