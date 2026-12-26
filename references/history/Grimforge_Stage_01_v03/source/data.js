/* Grimforge: shared tuning, geometry and equipment definitions. No external dependencies. */
'use strict';
window.GF = {};
(() => {
  const G = window.GF;
  G.VERSION = '0.3.0';
  G.W = 640; G.H = 360;
  G.BOUNDS = {l:150, r:490, t:72, b:328};
  G.TAU = Math.PI * 2;
  G.clamp = (n,a=0,b=1) => Math.min(b,Math.max(a,n));
  G.lerp = (a,b,t) => a+(b-a)*t;
  G.ease = t => {t=G.clamp(t);return t*t*(3-2*t);};
  G.dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  G.angle = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
  G.angleDiff = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));
  G.vec = (a,n=1) => ({x:Math.cos(a)*n,y:Math.sin(a)*n});
  G.segmentDistance = (p,a,b) => {
    const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;
    const t=den?G.clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/den):0;
    return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
  };
  G.insideStrike = (source,target,ev,facing) => {
    const a=facing+(ev.offset||0), range=ev.reach;
    if(ev.shape==='thrust') {
      const u=G.vec(a,range);
      return G.segmentDistance(target,source,{x:source.x+u.x,y:source.y+u.y}) <= (ev.width||8)+target.radius;
    }
    const distance=G.dist(source,target);
    const tolerance=Math.asin(Math.min(1,target.radius/Math.max(1,distance)));
    return distance <= range+target.radius && Math.abs(G.angleDiff(G.angle(source,target),a)) <= (ev.arc||1.0)+tolerance;
  };
  G.COLORS = {steel:'#c5d4d2',fire:'#ff9950',lightning:'#a8d8ff',poison:'#add36c'};
  G.WEAPONS = {
    short:{label:'Short sword',blade:'Short blade',handle:'Regular grip',damage:20,reach:29,cost:20,wind:.15,active:.10,recovery:.23,duration:.48,length:22,hands:1,style:'slash',special:'Quickdraw',description:'Two rapid, committed cuts.',specialCost:30},
    medium:{label:'Medium sword',blade:'Medium blade',handle:'Regular grip',damage:34,reach:39,cost:100/3,wind:.25,active:.10,recovery:.33,duration:.68,length:31,hands:1,style:'slash',special:'Piercing thrust',description:'A deep forward lunge and piercing stab.',specialCost:40},
    large:{label:'Large sword',blade:'Large blade',handle:'Two-hand grip',damage:50,reach:53,cost:50,wind:.48,active:.12,recovery:.44,duration:1.04,length:44,hands:2,style:'heavy',special:'Executioner',description:'Forward overhead strike with heavy knockback.',specialCost:60},
    halberd:{label:'Halberd',blade:'Short blade',handle:'Long shaft',damage:34,reach:64,cost:40,wind:.36,active:.12,recovery:.48,duration:.96,length:55,hands:2,style:'sweep',special:'Iron charge',description:'Committed forward charge. Hits and pushes every foe in its path.',specialCost:50},
    twinblade:{label:'Twinblade',blade:'Two medium blades',handle:'Dual-ended staff',damage:20,reach:44,cost:40,wind:.30,active:.10,recovery:.34,gap:.30,duration:1.04,length:34,hands:2,style:'spin',special:'Vortex advance',description:'Two advancing rotations. Eight contacts per rotation by default; 100 damage total.',specialCost:60},
    chain:{label:'Chain blade',blade:'Short blade',handle:'Retracting chain',damage:20,reach:53,cost:24,wind:.28,active:.42,recovery:.30,duration:1.00,length:21,hands:1,style:'orbit',special:'Hook & haul',description:'Throw, hook the first enemy, then drag it in. Pull damage and stagger on arrival.',specialCost:35},
    power:{label:'Dual wield',blade:'Two short blades',handle:'One in each hand',damage:20,reach:30,cost:100/3,wind:.16,active:.12,recovery:.28,duration:.56,length:22,hands:2,style:'dual',special:'Twin impale',description:'Both blades thrust forward together for heavy damage.',specialCost:35},
    unarmed:{label:'Unarmed',blade:'Armored fists',handle:'No weapon',damage:17,reach:19,cost:10,wind:.075,active:.055,recovery:.11,duration:.24,length:0,hands:2,style:'punch',special:'Close breaker',description:'Elbow, knee, then a driving kick. Provisional special.',specialCost:30}
  };
  G.ENEMY_WEAPONS = {
    short:{label:'Short sword',reach:29,length:22,wind:.55,interval:.42,style:'slash'},
    medium:{label:'Medium sword',reach:39,length:31,wind:.65,interval:.48,style:'slash'},
    spear:{label:'Spear',reach:61,length:53,wind:.73,interval:.52,style:'thrust'},
    unarmed:{label:'Unarmed',reach:21,length:0,wind:.45,interval:.36,style:'punch'}
  };
  G.DEFAULTS = {
    weapon:'medium',element:'steel',count:1,
    enemies:Array.from({length:9},(_,i)=>({weapon:['short','spear','medium','unarmed'][i%4],pattern:i===0?'one':i===1?'thrust':'mixed'})),
    options:{hitboxes:false,telegraphs:true,god:false,infinite:false,passive:false,sound:true,shake:true,speed:1,twinContacts:16}
  };
  G.copy = x => JSON.parse(JSON.stringify(x));
  G.freshDefaults = () => G.copy(G.DEFAULTS);
  G.event = (at,damage,reach,extra={}) => ({at,damage,reach,arc:1.15,active:.10,shape:'sector',push:0,...extra,hit:new Set(),started:false});
  G.makeAttack = (build,special,combo,contacts=16,balance=G.DEFAULTS.balance) => {
    const w=G.weaponFor(balance,build), base=G.WEAPONS[build], E=G.event;
    // Each committed action owns a snapshot. Live tuning never rewrites a running strike.
    const a={kind:special?'special':'light',style:w.style,t:0,duration:w.duration,wind:w.wind,
      events:[],combo,build,spent:false,weapon:{...w},runePower:balance.runes.power};
    const event=(at,damage,reach,extra={})=>E(at,damage,reach,{active:w.active,stagger:w.stagger,...extra});
    if(!special){
      a.events=[event(w.wind,w.damage,w.reach,{push:w.knockback})];
      if(build==='twinblade')a.events=[event(w.wind,w.damage,w.reach,{arc:Math.PI,push:w.knockback}),event(w.wind+w.gap,w.damage,w.reach,{arc:Math.PI,push:w.knockback})];
      if(build==='power')a.events=[event(w.wind,w.damage,w.reach,{hand:'left',push:w.knockback}),event(w.wind,w.damage,w.reach,{hand:'right',push:w.knockback})];
      if(build==='chain'){a.style='orbit';a.events=[event(w.wind,w.damage,w.reach,{arc:.35,push:w.knockback})];}
      if(build==='unarmed'){a.style=['jab','cross','hook','uppercut'][combo%4];a.events=[event(w.wind,w.damage,w.reach,{arc:.75,push:w.knockback})];}
      return a;
    }
    const reachScale=w.reach/base.reach, damageScale=w.damage/base.damage*w.specialScale;
    const S=(at,damage,reach,extra={})=>E(at,damage*damageScale,reach*reachScale,{...extra,stagger:extra.push?.26:0});
    switch(build){
      case 'short':a.duration=.58;a.wind=.11;a.events=[S(.11,20,31),S(.30,20,31)];break;
      case 'medium':a.style='thrust';a.duration=.86;a.wind=.32;a.events=[S(.32,68,57,{shape:'thrust',width:7})];break;
      case 'large':a.style='overhead';a.duration=1.30;a.wind=.65;a.events=[S(.65,100,60,{shape:'thrust',width:16,push:34})];break;
      case 'halberd':a.style='charge';a.duration=1.15;a.wind=.39;a.events=[S(.39,60,60,{shape:'thrust',width:11,active:.48,push:28})];break;
      case 'twinblade':a.style='vortex';a.wind=.30;a.duration=2.18;
        contacts=contacts===8?8:16;
        a.events=Array.from({length:contacts},(_,i)=>S(.30+i*(1.5/contacts),100/contacts,44,{arc:Math.PI,active:.065}));break;
      case 'chain':a.style='throw';a.wind=.28;a.duration=1.58;a.castReach=balance.abilities.chainRange*reachScale;a.pullDamage=balance.abilities.pullDamage*damageScale;a.pullStagger=balance.abilities.pullStagger;a.events=[S(.28,balance.abilities.hookDamage,22,{active:1})];break;
      case 'power':a.style='dualstab';a.wind=.30;a.duration=.92;a.events=[S(.30,40,44,{shape:'thrust',width:8,hand:'left'}),S(.30,40,44,{shape:'thrust',width:8,hand:'right'})];break;
      case 'unarmed':a.style='breaker';a.wind=.13;a.duration=1.04;a.events=[S(.13,17,20),S(.38,20,21),S(.68,28,29,{push:20})];break;
    }
    return a;
  };
})();
