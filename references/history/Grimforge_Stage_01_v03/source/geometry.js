/* Original reusable meshes and hand-authored procedural materials. */
'use strict';
(() => {
const G=window.GF,V=G.V3,M=G.M4;
class Shapes{
 constructor(gpu){this.gpu=gpu;this.raw={};this.meshes={};this.create();}
 tri(out,a,b,c,n=null,uv=[[0,0],[1,0],[1,1]],color=[1,1,1]){n=n||V.norm(V.cross(V.sub(b,a),V.sub(c,a)));[a,b,c].forEach((p,i)=>out.push(...p,...n,...uv[i],...color));}
 quad(out,a,b,c,d,n=null){n=n||V.mul(V.norm(V.cross(V.sub(b,a),V.sub(c,a))),-1);this.tri(out,a,b,c,n,[[0,0],[1,0],[1,1]]);this.tri(out,a,c,d,n,[[0,0],[1,1],[0,1]]);}
 add(id,raw){this.raw[id]=raw;this.meshes[id]=this.gpu.mesh(raw);}
 create(){
  let out=[];const inn=.45;
  for(let ax=0;ax<3;ax++)for(const sign of [-1,1]){
    const other=[0,1,2].filter(i=>i!==ax),pts=[[-inn,-inn],[inn,-inn],[inn,inn],[-inn,inn]].map(q=>{const p=[0,0,0];p[ax]=sign*.5;p[other[0]]=q[0];p[other[1]]=q[1];return p;}),normal=[0,0,0];normal[ax]=sign;this.quad(out,...pts,normal);
  }
  for(let free=0;free<3;free++)for(const sa of [-1,1])for(const sb of [-1,1]){
    const a=(free+1)%3,b=(free+2)%3,pts=[];for(const [f,swap]of [[-inn,0],[inn,0],[inn,1],[-inn,1]]){const p=[0,0,0];p[free]=f;p[a]=sa*(swap?inn:.5);p[b]=sb*(swap?.5:inn);pts.push(p);}const n=[0,0,0];n[a]=sa;n[b]=sb;this.quad(out,...pts,V.norm(n));
  }
  for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1])this.tri(out,[sx*.5,sy*inn,sz*inn],[sx*inn,sy*.5,sz*inn],[sx*inn,sy*inn,sz*.5],V.norm([sx,sy,sz]));this.add('box',out);
  out=[];const n=12,m=8;for(let y=0;y<m;y++)for(let x=0;x<n;x++){
   const p=(xx,yy)=>{const a=xx/n*G.TAU,b=yy/m*Math.PI;return [Math.cos(a)*Math.sin(b)*.5,Math.cos(b)*.5,Math.sin(a)*Math.sin(b)*.5];};
   const pa=p(x,y),pb=p(x+1,y),pc=p(x+1,y+1),pd=p(x,y+1);
   for(const [a,b,c]of [[pa,pb,pc],[pa,pc,pd]])for(const v of [a,b,c])out.push(...v,...V.norm(v),x/n,y/m,1,1,1);
  }this.add('sphere',out);
  for(const [name,taper]of [['cylinder',1],['taper',.68]]){out=[];for(let i=0;i<12;i++){
   const a=i/12*G.TAU,b=(i+1)/12*G.TAU,pa=[Math.cos(a)*.5,-.5,Math.sin(a)*.5],pb=[Math.cos(b)*.5,-.5,Math.sin(b)*.5],pc=[Math.cos(b)*.5*taper,.5,Math.sin(b)*.5*taper],pd=[Math.cos(a)*.5*taper,.5,Math.sin(a)*.5*taper];this.quad(out,pa,pb,pc,pd);this.tri(out,[0,.5,0],pd,pc,[0,1,0]);this.tri(out,[0,-.5,0],pb,pa,[0,-1,0]);}this.add(name,out);}
  out=[];const hr=[[-.5,.31],[-.25,.48],[.15,.46],[.39,.30],[.5,.04]];for(let j=0;j<hr.length-1;j++)for(let i=0;i<12;i++){const q=(k,ii)=>{const a=ii/12*G.TAU;return [Math.cos(a)*hr[k][1],hr[k][0],Math.sin(a)*hr[k][1]];};this.quad(out,q(j,i),q(j,i+1),q(j+1,i+1),q(j+1,i));}this.add('helmet',out);
  out=[];for(let i=0;i<24;i++){const a=i/24*G.TAU,b=(i+1)/24*G.TAU;this.tri(out,[0,0,0],[Math.cos(a)*.5,0,Math.sin(a)*.5],[Math.cos(b)*.5,0,Math.sin(b)*.5],[0,1,0]);}this.add('disc',out);
  out=[];this.quad(out,[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],[0,0,1]);this.add('plane',out);
  out=[];const rings=[{y:0,w:.5,d:.13},{y:.82,w:.42,d:.12},{y:1,w:0,d:0}];for(let k=0;k<2;k++)for(let i=0;i<4;i++){
   const p=(r,j)=>{const a=j/4*G.TAU;return [Math.cos(a)*r.w,r.y,Math.sin(a)*r.d];};const a=p(rings[k],i),b=p(rings[k],i+1),c=p(rings[k+1],i+1),d=p(rings[k+1],i);this.quad(out,a,b,c,d);}this.add('blade',out);
  out=[];for(let i=0;i<32;i++)for(let j=0;j<6;j++){const p=(a,b)=>{a=a/32*G.TAU;b=b/6*G.TAU;return [Math.cos(a)*(.46+.04*Math.cos(b)),Math.sin(b)*.04,Math.sin(a)*(.46+.04*Math.cos(b))];};this.quad(out,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1));}this.add('ring',out);
  out=[];const points=[[-.45,0],[.20,-.22],[.62,.05],[.52,.45],[.15,.65],[-.30,.40]];for(let i=1;i<points.length-1;i++){this.tri(out,[...points[0],.08],[...points[i],.08],[...points[i+1],.08],[0,0,1]);this.tri(out,[...points[0],-.08],[...points[i+1],-.08],[...points[i],-.08],[0,0,-1]);}for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];this.quad(out,[...a,-.08],[...b,-.08],[...b,.08],[...a,.08]);}this.add('axe',out);
 }
 batch(entries){const out=[];for(const e of entries){const raw=this.raw[e.shape],m=e.m,col=e.color||[1,1,1],normal=M.normal(m);for(let i=0;i<raw.length;i+=11){const p=M.point(m,raw.slice(i,i+3)),n0=raw.slice(i+3,i+6),n=V.norm([normal[0]*n0[0]+normal[3]*n0[1]+normal[6]*n0[2],normal[1]*n0[0]+normal[4]*n0[1]+normal[7]*n0[2],normal[2]*n0[0]+normal[5]*n0[1]+normal[8]*n0[2]]);out.push(...p,...n,raw[i+6]*(e.uvScale||1),raw[i+7]*(e.uvScale||1),...col);}}return this.gpu.mesh(out);}
 material(kind){const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d');let seed=kind.length*76321;const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};c.fillStyle=kind==='wood'?'#9c8c79':kind==='cloth'?'#aaaaa5':'#b2b1a8';c.fillRect(0,0,128,128);
  for(let i=0;i<2500;i++){const v=Math.floor(100+r()*135);c.fillStyle=`rgba(${v},${v},${v},${.1+r()*.3})`;c.fillRect(r()*128,r()*128,1+r()*(kind==='stone'?9:2),1+r()*3);}
  if(kind==='stone'){for(let i=0;i<45;i++){const x=r()*128,y=r()*128,rad=5+r()*30,g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,r()<.5?'rgba(35,39,36,.20)':'rgba(231,219,197,.16)');g.addColorStop(1,'rgba(60,65,58,0)');c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2);}for(let i=0;i<20;i++){c.strokeStyle='rgba(25,30,29,.19)';c.lineWidth=.3+r();c.beginPath();let x=r()*128,y=r()*128;c.moveTo(x,y);for(let j=0;j<4;j++){x+=r()*17-8;y+=r()*12-5;c.lineTo(x,y);}c.stroke();}}
  if(kind==='metal'){for(let i=0;i<80;i++){c.strokeStyle='rgba(245,233,208,.18)';c.beginPath();const x=r()*128,y=r()*128;c.moveTo(x,y);c.lineTo(x+r()*10,y+r()*24);c.stroke();}}
  if(kind==='cloth'){c.globalAlpha=.16;for(let y=0;y<128;y+=3){c.fillStyle=y%2?'#333':'#eee';c.fillRect(0,y,128,1);}c.globalAlpha=1;}
  if(kind==='wood'){for(let i=0;i<60;i++){c.strokeStyle='rgba(28,23,18,.25)';const x=r()*128;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+10,40,x-12,80,x+2,128);c.stroke();}}
  return this.gpu.texture(cv);
 }
}
G.Shapes=Shapes;
})();
