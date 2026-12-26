/* Articulated armor rig. Hands solve to grips; legs solve to planted foot targets. */
'use strict';
(() => {
const G=window.GF,V=G.V3,M=G.M4,E=G.ease;
function solve(s,t,l1,l2,pole){const d0=V.sub(t,s),d=G.clamp(V.len(d0),.02,l1+l2-.001),u=V.norm(d0),proj=V.sub(pole,V.mul(u,V.dot(pole,u))),p=V.norm(proj),co=G.clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),elbow=V.add(s,V.add(V.mul(u,l1*co),V.mul(p,l1*Math.sqrt(Math.max(0,1-co*co)))));return {joint:elbow,end:V.add(s,V.mul(u,d))};}
function rotY(p,a){return [Math.cos(a)*p[0]+Math.sin(a)*p[2],p[1],-Math.sin(a)*p[0]+Math.cos(a)*p[2]];}
class Rig{
 constructor(renderer,entity,enemy){this.r=renderer;this.id=entity.id;this.enemy=enemy;this.phase=0;this.last=G.world(entity);this.feet=[null,null];this.swing=[false,false];this.death=0;this.poseRoot=0;this.gripError=0;}
 draw(items,e,sim,dt){const r=this.r,enemy=this.enemy,a=e.action,w=enemy?G.ENEMY_WEAPONS[e.weapon]:(a?.weapon||G.weaponFor(sim.balance,e.weapon)),style=a?.style||'',t=a?.t||0,wind=a?.wind||.25;
  const pos=G.world(e),walkDist=V.len(V.sub(pos,this.last));if(e.moving)this.phase+=walkDist/.82*G.TAU;this.last=pos;
  const armor=enemy?[.48,.48,.41]:[.63,.60,.50],gold=enemy?[.44,.36,.22]:[.67,.48,.23],cloth=enemy?[.15,.21,.17]:[.32,.065,.09],dark=[.14,.16,.17];
  const flash=e.flash>0?Math.min(.55,e.flash*4):0;const tint=c=>c.map(x=>x+(1-x)*flash);
  let crouch=0,twist=0,lean=0,lift=0,roll=0,fall=0;
  if(a&&a.kind!=='dodge'){
    const anticipation=E(t/Math.max(.04,wind));crouch=-.08*anticipation;twist=-.38*anticipation;
    if(t>=wind){const q=E((t-wind)/.16);twist=G.lerp(-.38,.48,q);lean=.12*Math.sin(Math.PI*G.clamp((t-wind)/.34));crouch=G.lerp(-.08,0,E((t-wind)/.24));}
    if(t>a.duration-.20){const q=E((t-(a.duration-.2))/.2);twist*=1-q;lean*=1-q;crouch*=1-q;}
  }
  if(style==='vortex'||style==='spin'){twist=(t<wind?-.45*E(t/wind):(t-wind)/(a.duration-wind)*Math.PI*4);}
  if(style==='orbit')twist=t<wind?-.4*E(t/wind):(t<wind+w.active?-.4+(t-wind)/w.active*G.TAU:G.TAU-.4);
  if(style==='shockwave'){crouch=-.15*Math.sin(Math.PI*G.clamp(t/.85));twist=0;lean=-.13*Math.sin(Math.PI*G.clamp(t/.85));}
  if(e.blockHeld||e.state==='block'){crouch=-.07;twist=.15;lean=.04;}
  if(e.stun>0||e.parried>0||e.hookedBy){lean=-.20;crouch=-.12;twist=.18;}
  if(a?.kind==='dodge'){const q=G.clamp(t/a.duration);roll=-G.TAU*E(q);lift=.18*Math.sin(q*Math.PI);crouch=-.24;}
  if(e.dead){this.death=Math.min(1,this.death+dt*2.9);fall=E(this.death);crouch=-.78*fall;twist=.25;lean=.1;}
  const yaw=Math.PI/2-e.face,root=M.compose([pos[0],lift,pos[2]],[roll,yaw,fall*1.38]);
  const body=M.mul(root,M.compose([0,crouch,0],[lean,twist,0]));
  const bodyP=p=>M.point(M.compose([0,crouch,0],[lean,twist,0]),p);
  const paint={parent:body,tex:r.tex.metal,metal:.65};
  r.part(items,'sphere',[0,1.18,0],[.59,.61,.34],tint(armor),paint);
  r.part(items,'box',[0,1.24,.13],[.42,.37,.09],tint(armor.map(v=>v*1.09)),paint);
  r.part(items,'box',[0,1.02,.005],[.43,.19,.32],dark,{parent:body,tex:r.tex.cloth});
  r.part(items,'box',[0,.91,0],[.47,.12,.34],gold,paint);
  r.part(items,'box',[0,.92,.19],[.10,.09,.045],gold.map(v=>v*1.4),paint);
  r.part(items,'sphere',[0,1.31,.19],[.13,.15,.05],gold,paint);
  // Separate overlapping tassets cover the pelvis without stretching with the legs.
  for(const side of [-1,1])r.part(items,'box',[side*.135,.77,.13],[.22,.30,.10],tint(armor.map(v=>v*.8)),{...paint,rot:[-.1,side*.13,side*.035]});
  r.part(items,'box',[0,.74,-.21],[.44,.80,.035],cloth,{parent:body,tex:r.tex.cloth,rot:[-.08-Math.sin(this.phase)*.05,0,0]});
  r.part(items,'sphere',[0,1.50,0],[.22,.20,.23],dark,{parent:body});
  r.part(items,'helmet',[0,1.71,.005],[.37,.44,.37],tint(armor),paint);
  r.part(items,'box',[0,1.66,.145],[.32,.24,.12],tint(armor),paint);
  r.part(items,'box',[0,1.72,.209],[.275,.032,.018],[.035,.044,.042],{parent:body});
  r.part(items,'box',[0,1.61,.211],[.025,.12,.025],gold,paint);
  for(const x of [-.083,.083])r.part(items,'box',[x,1.62,.211],[.045,.012,.012],dark,{parent:body});
  r.part(items,'box',[0,1.88,-.015],[.045,.065,.25],gold,paint);
  // Foot trajectories use support positions in world space rather than body translation.
  for(let j=0;j<2;j++){
    const side=j===0?-1:1,ph=(this.phase+j*Math.PI)%(G.TAU),swinging=ph<Math.PI;
    let foot=[side*.17,.09,.07+side*.05];
    if(e.moving&&!a&&!e.dead){
      if(swinging){const q=ph/Math.PI;foot=[side*.17,.09+Math.sin(q*Math.PI)*.16,G.lerp(-.26,.30,E(q))];this.feet[j]=null;}
      else {if(!this.feet[j])this.feet[j]=V.add(pos,rotY([side*.17,.09,.30],yaw));foot=rotY(V.sub(this.feet[j],pos),-yaw);foot[1]=.09;foot[2]=G.clamp(foot[2],-.37,.36);}
    } else {this.feet[j]=null;if(a&&a.kind!=='dodge'){foot[2]=side<0?.27:-.19;if(style==='thrust'||style==='dualstab'||style==='riposte')foot[2]+=side<0?.1:0;}if(a?.kind==='dodge')foot=[side*.16,.40,.10];}
    const hip=[side*.16,.88+crouch,0],leg=solve(hip,foot,.44,.44,[0,.1,1]);
    r.segment(items,hip,leg.joint,.20,.19,tint(armor.map(v=>v*.72)),{parent:root,tex:r.tex.metal,metal:.5});
    r.segment(items,leg.joint,leg.end,.16,.15,tint(armor),{parent:root,tex:r.tex.metal,metal:.6});
    r.part(items,'sphere',V.add(leg.joint,[0,0,.055]),[.19,.19,.14],armor,{parent:root,tex:r.tex.metal,metal:.5});
    r.part(items,'box',[leg.end[0],leg.end[1],leg.end[2]+.065],[.19,.15,.34],dark,{parent:root,tex:r.tex.metal,metal:.3});
    r.part(items,'box',[leg.end[0],leg.end[1]+.07,leg.end[2]+.08],[.17,.045,.25],tint(armor),{parent:root,tex:r.tex.metal,metal:.5});
  }
  // Authored local weapon trajectories. Blade art remains independent of damage rules.
  let handR=[-.29,1.03,.29],handL=[.28,1.14,.19],dir=V.norm([.22,.42,.9]),offDir=null;
  let physicalStyle=style;const isUnarmed=e.weapon==='unarmed';
  let ev=null;if(a?.events?.length){ev=a.events[0];for(const candidate of a.events)if(t>=candidate.at-.13)ev=candidate;}
  let strike=0,atkPhase=0;
  if(a&&!['dodge','shockwave'].includes(style)){
    const at=ev?.at??wind,active=ev?.active??.12;
    if(t<at){const q=E(t/Math.max(.04,at));atkPhase=-1;strike=q;}
    else if(t<at+active){atkPhase=0;strike=E((t-at)/active);}
    else {atkPhase=1;strike=E((t-at-active)/Math.max(.08,a.duration-at-active));}
    if(['thrust','dualstab','riposte','charge'].includes(style)||a.kind==='riposte'){
      let extension=t<at?G.lerp(.27,.08,E(t/at)):t<at+.12?G.lerp(.08,.63,E((t-at)/.12)):G.lerp(.63,.30,E((t-at-.12)/.35));
      handR=[-.15,1.07,extension];handL=[.15,1.07,extension];dir=[0,.02,1];offDir=dir;
    }else if(style==='overhead'){
      const angle=t<wind?G.lerp(.4,-1.9,E(t/wind)):G.lerp(-1.9,1.05,E((t-wind)/.16));
      handR=[-.10,1.20-Math.sin(angle)*.37,.25+Math.cos(angle)*.15];dir=V.norm([0,-Math.sin(angle),Math.cos(angle)]);
      if(t>wind+.22){const q=E((t-wind-.22)/.35);handR=V.mix(handR,[-.29,1.03,.29],q);dir=V.norm(V.mix(dir,[.22,.42,.9],q));}
    }else if(style==='throw'){
      const q=t<wind?E(t/wind):E((t-wind)/.12);handR=t<wind?V.mix([-.29,1.03,.29],[-.43,1.22,.10],q):[-.24,1.10,.51];dir=[0,.08,1];
    }else if(!isUnarmed){
      let ang=t<at?G.lerp(.35,-1.65,E(t/Math.max(.04,at))):t<at+active?G.lerp(-1.65,1.65,E((t-at)/active)):G.lerp(1.65,.35,E((t-at-active)/Math.max(.08,a.duration-at-active)));
      if(style==='orbit')ang=t<wind?G.lerp(.3,-Math.PI,E(t/wind)):t<wind+w.active?-Math.PI+(t-wind)/w.active*G.TAU:G.lerp(Math.PI,.3,E((t-wind-w.active)/w.recovery));
      if(style==='vortex'||style==='spin')ang=t<wind?-.8:((t-wind)*7.0);
      const bodyAngle=ang-twist;handR=[Math.sin(bodyAngle)*.34-.08,1.08,.18+Math.cos(bodyAngle)*.30];dir=V.norm([Math.sin(bodyAngle),.08,Math.cos(bodyAngle)]);
      if(e.weapon==='power'){handR=[-.24,1.10,.32];handL=[.24,1.10,.32];dir=V.norm([-Math.sin(ang),.1,Math.cos(ang)]);offDir=V.norm([Math.sin(ang),.1,Math.cos(ang)]);}
    }
  }
  if(isUnarmed){
    handR=[-.29,1.27,.25];handL=[.29,1.30,.30];
    if(a){const at=ev?.at??wind;let q=t<at?0:t<at+.06?E((t-at)/.06):1-E((t-at-.06)/.12);q=G.clamp(q);
      if(['jab','hook'].includes(style)){handL=V.mix(handL,style==='hook'?[-.20,1.37,.55]:[.23,1.30,.62],q);}
      else if(style==='uppercut')handR=V.mix([-.29,1.06,.28],[-.18,1.52,.48],q);
      else handR=V.mix(handR,[-.22,1.32,.60],q);
    }
  }
  if(style==='shockwave'){const q=E(t/Math.max(.04,wind));handR=[-.36-q*.10,1.02+q*.23,.20];handL=[.36+q*.10,1.02+q*.23,.20];dir=[-.25,.9,.2];}
  if(e.blockHeld||e.state==='block'){handR=[-.05,1.24,.39];handL=[.13,1.18,.26];dir=V.norm([-.65,.65,.30]);if(e.parryWindow>0){handR[0]=-.15;dir=V.norm([-.2,.9,.25]);}}
  if(e.stun>0||e.parried>0||e.dead){handR=[-.34,.93,.12];handL=[.34,.94,.12];dir=V.norm([.15,-.70,.5]);}
  if((w.hands===2||e.weapon==='spear')&&e.weapon!=='power'&&!isUnarmed)handL=V.sub(handR,V.mul(dir,e.weapon==='halberd'?.33:.16));
  // Hands and attachment point share the same target. Both forearms use a two-bone solve.
  const hr=bodyP(handR),hl=bodyP(handL),sr=bodyP([-.31,1.38,0]),sl=bodyP([.31,1.38,0]);
  let actualR=hr,actualL=hl;
  for(const [side,s,h] of [[-1,sr,hr],[1,sl,hl]]){
    const arm=solve(s,h,.35,.35,[side,-.2,-.35]);if(side<0)actualR=arm.end;else actualL=arm.end;
    r.part(items,'sphere',s,[.27,.22,.29],tint(armor),{parent:root,tex:r.tex.metal,metal:.6});
    r.segment(items,s,arm.joint,.18,.17,tint(armor.map(v=>v*.8)),{parent:root,tex:r.tex.metal,metal:.5});
    r.part(items,'sphere',arm.joint,[.16,.16,.17],dark,{parent:root});
    r.segment(items,arm.joint,arm.end,.16,.14,tint(armor),{parent:root,tex:r.tex.metal,metal:.65});
    r.part(items,'box',arm.end,[.13,.14,.15],gold,{parent:root,tex:r.tex.metal,metal:.45,rot:[0,twist,0]});
  }
  this.gripError=V.len(V.sub(actualR,hr));
  if(!isUnarmed){
    const localDir=M.dir(M.compose([0,0,0],[lean,twist,0]),dir),weaponRoot=M.mul(root,M.aim(actualR,localDir)),element=enemy?'steel':e.element;
    const length=(w.length||30)/24;
    if(e.weapon==='chain'&&a&&(style==='orbit'||style==='throw')){
      const start=M.point(root,actualR);let tip;
      if(style==='throw'){
        const h=sim.enemies.find(x=>x.id===a.hookTarget&&!x.dead);
        if(h&&!a.pullApplied){tip=G.world(h);tip[1]=1.1;}else {const p=sim.chainTip(a);tip=G.world(p);tip[1]=1.1;}
      }else {const phase=G.clamp((t-wind)/w.active),angle=a.face-Math.PI+phase*G.TAU;const reach=(a.weapon.reach-5)/24;tip=[pos[0]+Math.cos(angle)*reach,1.03,pos[2]+Math.sin(angle)*reach];if(t<wind)tip=V.mix(start,tip,E(t/wind));if(t>wind+w.active)tip=V.mix(tip,start,E((t-wind-w.active)/w.recovery)*.7);}
      const delta=V.sub(tip,start),len=V.len(delta),count=Math.max(4,Math.min(24,Math.ceil(len/.15)));
      for(let i=0;i<count;i++){const q=(i+.5)/count,p=V.mix(start,tip,q);p[1]-=Math.sin(q*Math.PI)*.10;r.part(items,'ring',p,[.08,.08,.11],gold,{rot:[Math.PI/2,i%2*Math.PI/2,0],metal:.6});}
      const d=V.norm(delta);r.weapon(items,M.aim(tip,d),'short',element,length);
    }else r.weapon(items,weaponRoot,e.weapon,element,length);
    if(e.weapon==='power'){
      const dl=M.dir(M.compose([0,0,0],[lean,twist,0]),offDir||[-.22,.42,.9]);r.weapon(items,M.mul(root,M.aim(actualL,dl)),'short',element,length);
    }
  }
  // A contact shadow stays at ground level when the body leans, rolls or recoils.
  r.part(items,'disc',[pos[0],.028,pos[2]],[.87,.01,.64],[.018,.022,.025,.30],{cast:false});
 }
}
G.Rig=Rig;
})();
