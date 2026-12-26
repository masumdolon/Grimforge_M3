/* Grimforge: deterministic 120 Hz combat simulation, separate from rendering. */
'use strict';
(() => {
 const G=window.GF, STEP=1/120;
 class Simulation {
  constructor(config) {this.reset(config);}
  reset(config) {
    this.generation=(this.generation||0)+1;
    this.config=G.copy(config);this.options=this.config.options;
    this.balance=G.normalizeBalance(config.balance);this.config.balance=G.copy(this.balance);this.nextAttackAt=0;
    this.time=0;this.status='ready';this.paused=false;this.tick=0;this.seed=76243;
    this.particles=[];this.projectiles=[];this.fx=[];this.labels=[];this.corpses=[];this.log=[];
    this.hitstop=0;this.shake=0;this.combo=0;this.comboAge=0;this.toast='';this.toastTime=0;
    this.input={x:0,y:0,light:false,block:false};this.pending={};this.serial=0;
    this.stats={damageDealt:0,damageTaken:0,attacks:0,specials:0,parries:0,blocks:0,dodges:0,kills:0,time:0,maxAttackersObserved:0,enemyCombos:0};
    this.player={id:0,x:270,y:218,radius:7,face:0,hp:3,stamina:100,staminaDelay:0,action:null,
      state:'idle',walk:0,moving:false,flash:0,invul:0,parryWindow:0,parryCooldown:0,blockHeld:false,
      specialReady:true,charge:0,riposteTarget:null,stun:0,weapon:config.weapon,element:config.element,dead:false};
    this.enemies=Array.from({length:config.count},(_,i)=>{
      const c=config.enemies[i],a=(i/Math.max(1,config.count))*G.TAU;
      let x=350+Math.cos(a)*80,y=200+Math.sin(a)*80;
      if(config.count===1){x=350;y=218;}
      if(config.count===2){x=350+i*42;y=185+i*60;}
      return {id:i+1,x,y,radius:7,face:Math.PI,hp:100,weapon:c.weapon,pattern:c.pattern,sequence:i%4,
        action:null,state:'idle',walk:0,moving:false,flash:0,stun:0,parried:0,poison:0,poisonTick:0,
        cooldown:1+i*.15,engage:false,waitAge:0,slot:(i/config.count)*G.TAU,dead:false,kx:0,ky:0};
    });
    this.say('Configure the encounter, then deploy.',1.5);this.record('Encounter configured');
  }
  rand(){this.seed=(this.seed*1664525+1013904223)>>>0;return this.seed/4294967296;}
  record(text){this.log.push({t:+this.time.toFixed(3),event:text});if(this.log.length>160)this.log.shift();}
  say(text,seconds=1.7){this.toast=text;this.toastTime=seconds;}
  start(){if(this.status==='ready'){this.status='active';this.record('Encounter started');this.say('Keep your spacing. Watch their shoulders.',2);}}
  setPaused(v){this.paused=v;this.input.light=false;this.input.block=false;this.input.x=0;this.input.y=0;this.pending={};this.player.parryWindow=0;}
  press(action){this.pending[action]=true;}
  sfx(name){if(G.audio)G.audio.play(name);}
  spend(n){const p=this.player;if(!this.options.infinite&&p.stamina+.001<n){this.say('Not enough stamina',.65);this.sfx('deny');return false;}
    if(!this.options.infinite)p.stamina=Math.max(0,p.stamina-n);p.staminaDelay=this.balance.defense.regenDelay;return true;}
  attack(special=false){
    const p=this.player;if(p.dead||p.action||p.stun>0)return false;
    if(!special&&p.riposteTarget) {
      const target=this.enemies.find(e=>e.id===p.riposteTarget&&e.parried>0&&!e.dead);
      if(target&&G.dist(p,target)<80) {
        if(!this.spend(10))return false;
        p.face=G.angle(p,target);p.action={id:++this.serial,kind:'riposte',style:'riposte',t:0,duration:1.08,wind:.38,face:p.face,build:p.weapon,target:target.id,startX:p.x,startY:p.y,events:[]};
        p.state='riposte';p.riposteTarget=null;p.parryWindow=0;p.invul=1.08;target.stun=1.25;target.parried=0;target.action=null;
        this.record('Riposte started: invulnerable');this.say('RIPOSTE',1.08);return true;
      }
    }
    if(p.blockHeld||this.input.block)return false;
    if(special&&!p.specialReady){this.say(`Special locked: ${p.charge}/3 defeats`,.8);this.sfx('deny');return false;}
    const w=G.weaponFor(this.balance,p.weapon);if(!this.spend(special?w.specialCost:w.cost))return false;
    if(this.comboAge>.85)this.combo=0;
    const a=G.makeAttack(p.weapon,special,this.combo,this.options.twinContacts,this.balance);
    a.id=++this.serial;a.face=p.face;a.origin={x:p.x,y:p.y};a.element=p.element;
    if(special&&p.element==='lightning'){
      a.style='shockwave';a.wind=.38;a.duration=1.05;a.events=[G.event(.38,0,0,{active:.08})];
      a.shockDamage=this.balance.abilities.lightningDamage*this.balance.runes.power;
      a.shockStagger=this.balance.abilities.lightningStagger;
    }
    p.action=a;p.state='attack';p.parryWindow=0;this.combo++;this.comboAge=0;
    this.stats.attacks++;if(special){p.specialReady=false;p.charge=0;this.stats.specials++;}
    this.record(`${special?'Special':'Light'}: ${p.weapon} / ${a.style}`);return true;
  }
  dodge(){
    const p=this.player;if(p.action||p.stun>0||p.dead)return false;
    if(!this.spend(this.balance.defense.dodgeCost))return false;
    const dir=(this.input.x||this.input.y)?Math.atan2(this.input.y,this.input.x):p.face;
    p.action={kind:'dodge',style:'dodge',t:0,duration:.44,face:dir,events:[],build:p.weapon};
    p.face=dir;p.state='dodge';p.parryWindow=0;p.blockHeld=false;this.stats.dodges++;this.sfx('dodge');return true;
  }
  beginBlock(){
    const p=this.player;if(p.action||p.stun>0||p.dead||p.stamina<=0)return;
    p.blockHeld=true;p.state='block';
    if(p.parryCooldown<=0){p.parryWindow=this.balance.defense.parryWindow;p.parryCooldown=.56;this.record('Parry window opened');}
  }
  step(dt=STEP){
    if(this.paused)return;
    this.tick++;if(this.toastTime>0)this.toastTime-=dt;
    for(const f of this.fx)f.life-=dt;this.fx=this.fx.filter(f=>f.life>0);
    for(const l of this.labels){l.life-=dt;l.y-=dt*9;}this.labels=this.labels.filter(l=>l.life>0);
    for(const q of this.particles){q.life-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=18*dt;}this.particles=this.particles.filter(q=>q.life>0);
    this.shake=Math.max(0,this.shake-dt*13);
    if(this.status!=='active')return;
    if(this.hitstop>0){this.hitstop-=dt;return;}
    this.time+=dt;this.stats.time=this.time;this.comboAge+=dt;
    const p=this.player;
    for(const a of [p,...this.enemies]){a.flash=Math.max(0,a.flash-dt);a.stun=Math.max(0,a.stun-dt);}
    p.invul=Math.max(0,p.invul-dt);p.parryWindow=Math.max(0,p.parryWindow-dt);p.parryCooldown=Math.max(0,p.parryCooldown-dt);
    p.staminaDelay=Math.max(0,p.staminaDelay-dt);
    p.blockHeld=!!(this.input.block&&!p.action&&p.stun<=0&&p.stamina>0);
    if(this.pending.block)this.beginBlock();
    // Inputs never replace an active action. The entire attack and recovery must complete.
    if(!p.action&&p.stun<=0){
      const moving=this.input.x||this.input.y;
      if(moving)p.face=Math.atan2(this.input.y,this.input.x);
      if(this.pending.dodge)this.dodge();
      else if(this.pending.special)this.attack(true);
      else if(this.pending.light||this.input.light)this.attack(false);
    }
    this.pending={};
    p.moving=false;
    if(p.action)this.advancePlayerAction(dt);
    else if(p.stun<=0){
      const n=Math.hypot(this.input.x,this.input.y);p.state=p.blockHeld?'block':'idle';
      if(n){const speed=p.blockHeld?44:91;p.x+=this.input.x/n*speed*dt;p.y+=this.input.y/n*speed*dt;p.walk+=dt*11;p.moving=true;}
    } else p.state='stagger';
    if(!p.action&&!p.blockHeld&&p.staminaDelay<=0)p.stamina=Math.min(100,p.stamina+this.balance.defense.regen*dt);
    if(this.options.infinite)p.stamina=100;
    this.bound(p);
    this.planPressure(dt);
    for(const e of this.enemies)if(!e.dead)this.advanceEnemy(e,dt);
    this.separate(dt);
    for(const a of this.projectiles)this.advanceProjectile(a,dt);
    this.projectiles=this.projectiles.filter(a=>a.life>0);
    if(p.hp<=0&&!p.dead){p.dead=true;p.action=null;this.status='defeat';this.record('Player defeated');this.sfx('defeat');}
    else if(this.enemies.every(e=>e.dead)&&!p.action){this.status='clear';this.record('Encounter cleared');this.sfx('clear');}
  }
  bound(a){const b=G.BOUNDS;a.x=G.clamp(a.x,b.l+a.radius,b.r-a.radius);a.y=G.clamp(a.y,b.t+a.radius,b.b-a.radius);}
  advancePlayerAction(dt){
    const p=this.player,a=p.action;a.t+=dt;const t=a.t;
    if(a.kind==='dodge'){
      const v=G.vec(a.face,235*Math.sin(Math.PI*G.clamp(t/.44)));
      p.x+=v.x*dt;p.y+=v.y*dt;
      if(t>.035&&t<.31)p.invul=Math.max(p.invul,dt*2);
      if(this.tick%4===0)this.fx.push({kind:'ghost',x:p.x,y:p.y,face:p.face,life:.14,total:.14});
    } else if(a.kind==='riposte'){
      const e=this.enemies.find(e=>e.id===a.target);
      if(e){
        if(t<.32){const u=G.vec(a.face,17);const k=G.ease(t/.32);p.x=G.lerp(a.startX,e.x-u.x,k);p.y=G.lerp(a.startY,e.y-u.y,k);}
        if(t>=.44&&!a.spent){a.spent=true;this.hitEnemy(e,1000,a.face,0,'riposte');this.hitstop=.10;this.shake=2.5;this.sfx('riposte');}
      }
      p.invul=Math.max(p.invul,dt*2);
    } else {
      // The movement belongs to this action, not to WASD input: no voluntary cancellation.
      let speed=0;
      if(a.style==='charge'&&t>.39&&t<.87)speed=200;
      else if(a.style==='vortex'&&t>.3&&t<1.87)speed=43;
      else if((a.style==='thrust'||a.style==='overhead'||a.style==='dualstab')&&t>a.wind-.03&&t<a.wind+.13)speed=83;
      else if(t>a.wind-.025&&t<a.wind+.075)speed=a.build==='unarmed'?24:35;
      if(speed){const u=G.vec(a.face,speed*dt);p.x+=u.x;p.y+=u.y;}
      for(const ev of a.events){
        if(t>=ev.at&&!ev.started){ev.started=true;this.sfx(a.build==='unarmed'?'punch':a.build==='large'?'heavy':'swing');
          if(a.kind==='special'&&!a.runeReleased){a.runeReleased=true;this.releaseRune(a);}
        }
        if(t<ev.at||t>ev.at+ev.active)continue;
        if(a.style==='throw'){this.chainContact(a,ev);continue;}
        if(a.style==='shockwave')continue;
        const strikeFace=a.style==='orbit'?a.face-Math.PI+G.clamp((t-ev.at)/ev.active)*G.TAU:a.face;
        for(const e of this.enemies){
          if(e.dead||ev.hit.has(e.id))continue;
          if(G.insideStrike(p,e,ev,strikeFace)){ev.hit.add(e.id);this.hitEnemy(e,ev.damage,a.face,ev.push,a.build,ev.stagger);
            if(a.kind==='special')this.applyElement(a,e);
          }
        }
      }
    }
    if(t>=a.duration){this.finishHook(a);p.action=null;p.state='idle';p.staminaDelay=this.balance.defense.regenDelay;this.comboAge=0;}
  }
  chainTip(a){
    const p=this.player,phase=G.clamp((a.t-.28)/1.0),stretch=Math.sin(Math.PI*phase);
    const u=G.vec(a.face,18+stretch*((a.castReach||184)-18));return {x:p.x+u.x,y:p.y+u.y,returning:phase>=.5,phase};
  }
  finishHook(a){
    if(!a.hookTarget)return;
    const e=this.enemies.find(e=>e.id===a.hookTarget);
    if(e&&e.hookedBy===a.id){e.hookedBy=null;if(!e.dead){e.stun=Math.max(e.stun,a.pullStagger||1.1);e.cooldown=Math.max(e.cooldown,this.balance.enemy.recoveryMin);}}
  }
  chainContact(a,ev){
    const p=this.player,tip=this.chainTip(a),previous=a.previousTip||{x:p.x,y:p.y};
    if(!a.hookTarget&&!tip.returning){
      const candidates=this.enemies.filter(e=>!e.dead&&G.segmentDistance(e,previous,tip)<e.radius+7).sort((x,y)=>G.dist(p,x)-G.dist(p,y));
      const e=candidates[0];
      if(e){a.hookTarget=e.id;a.hookPosition={x:e.x,y:e.y};e.hookedBy=a.id;e.action=null;e.engage=false;e.kx=0;e.ky=0;
        this.hitEnemy(e,ev.damage,a.face,0,'chain',.1);this.applyElement(a,e);this.record(`Enemy ${e.id} hooked`);}
    }
    if(a.hookTarget){
      const e=this.enemies.find(e=>e.id===a.hookTarget);
      if(e&&!e.dead){
        e.action=null;e.engage=false;e.kx=0;e.ky=0;e.stun=Math.max(e.stun,.12);
        if(tip.returning){
          const f=G.ease(G.clamp((tip.phase-.5)/.46)),u=G.vec(a.face,24);
          e.x=G.lerp(a.hookPosition.x,p.x+u.x,f);e.y=G.lerp(a.hookPosition.y,p.y+u.y,f);this.bound(e);
          if(tip.phase>=.96&&!a.pullApplied){
            a.pullApplied=true;e.hookedBy=null;this.hitEnemy(e,a.pullDamage,a.face,0,'chain',a.pullStagger);
            e.stun=Math.max(e.stun,a.pullStagger);e.cooldown=this.balance.enemy.recoveryMin;
            this.say('PULLED / target staggered',1);this.record(`Enemy ${e.id} pulled to player`);
          }
        }
      }
    }
    a.previousTip={x:tip.x,y:tip.y};
  }
  releaseRune(a){
    const p=this.player;
    if(a.element==='fire'&&(a.runePower??this.balance.runes.power)>0){
      const size=a.build==='large'?29:['medium','halberd','twinblade'].includes(a.build)?21:14;
      const u=G.vec(a.face,12);
      this.projectiles.push({kind:'fire',x:p.x+u.x,y:p.y+u.y,face:a.face,radius:size,initialRadius:size,
        damage:(a.build==='large'?40:['medium','halberd','twinblade'].includes(a.build)?30:20)*(a.runePower??this.balance.runes.power),life:1.9,total:1.9,hit:new Set(),speed:200});
      this.sfx('fire');this.record(`Fire crescent released: fixed radius ${size}`);
    }
    if(a.element==='lightning'){
      this.fx.push({kind:'shockwave',x:p.x,y:p.y,life:1,total:1});
      for(const e of this.enemies){if(e.dead)continue;
        this.hitEnemy(e,a.shockDamage||0,G.angle(p,e),0,'lightning',a.shockStagger);
        if(!e.dead){e.stun=Math.max(e.stun,a.shockStagger);e.action=null;e.engage=false;e.cooldown=Math.max(e.cooldown,this.balance.enemy.recoveryMin);}
        this.fx.push({kind:'electrified',x:e.x,y:e.y,life:.65,total:.65});
      }
      this.sfx('lightning');this.shake=2;this.record('Lightning shockwave: all living enemies staggered');
    }
    if(a.element==='poison')this.fx.push({kind:'rune',element:'poison',x:p.x,y:p.y,life:.3,total:.3});
  }
  applyElement(a,e){
    if(a.element==='poison'&&!e.dead&&(a.runePower??this.balance.runes.power)>0){e.poison=3;e.poisonTick=.5;e.poisonDamage=3.5*(a.runePower??this.balance.runes.power);this.say('Poison applied',.6);}
  }

  advanceProjectile(a,dt){
    a.life-=dt;const u=G.vec(a.face,a.speed*dt);a.x+=u.x;a.y+=u.y;
    for(const e of this.enemies){if(e.dead||a.hit.has(e.id))continue;
      let hit=false;let previous=null;
      for(let i=0;i<=12;i++){
        const q=G.vec(a.face-1.03+i/12*2.06,a.radius),point={x:a.x+q.x,y:a.y+q.y};
        if(previous&&G.segmentDistance(e,previous,point)<e.radius+4){hit=true;break;}previous=point;
      }
      if(hit){a.hit.add(e.id);this.hitEnemy(e,a.damage,a.face,18,'fire');}
    }
    if(this.tick%3===0){const q=G.vec(a.face+(this.rand()-.5)*2.06,a.radius);this.particles.push({x:a.x+q.x,y:a.y+q.y-12,vx:-u.x*4,vy:-5,life:.25,color:'#f59649',size:1});}
  }
  advanceEnemy(e,dt){
    const p=this.player;if(e.hookedBy){e.moving=false;e.state='hooked';return;}e.parried=Math.max(0,e.parried-dt);e.moving=false;
    if(e.kx||e.ky){e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=Math.max(0,1-dt*14);e.ky*=Math.max(0,1-dt*14);}
    if(e.poison>0){e.poison-=dt;e.poisonTick-=dt;if(e.poisonTick<=0){e.poisonTick+=.5;this.hitEnemy(e,e.poisonDamage??3.5,0,0,'poison');}if(e.dead)return;}
    if(e.stun>0||e.parried>0){e.state=e.parried>0?'parried':'stagger';this.bound(e);return;}
    if(e.action){
      const a=e.action;a.t+=dt;
      if(a.t<a.wind-a.aimLock)a.face=G.angle(e,p);e.face=a.face;
      for(const ev of a.events){
        if(a.t>=ev.at&&!ev.started){ev.started=true;this.sfx('enemySwing');}
        if(a.t>=ev.at-.025&&a.t<ev.at+.075){const u=G.vec(a.face,a.style==='thrust'?72:24);e.x+=u.x*dt;e.y+=u.y*dt;}
        if(a.t<ev.at||a.t>ev.at+ev.active||ev.hit.has(0))continue;
        if(G.insideStrike(e,p,ev,a.face)){
          ev.hit.add(0);this.receiveHit(e,a);
          if(e.parried>0||e.dead)break;
        }
      }
      if(e.action&&a.t>=a.duration){e.action=null;e.cooldown=a.rest;e.state='idle';}
    } else if(!this.options.passive){
      e.cooldown=Math.max(0,e.cooldown-dt);
      const w=G.ENEMY_WEAPONS[e.weapon],distance=G.dist(e,p);e.face=G.angle(e,p);
      if(e.engage&&distance<=w.reach+4&&e.cooldown<=0&&this.enemyAttack(e)){
        // A slot is reserved through the whole committed combo, including recovery.
      }else{
        const slot=e.slot+this.time*.045;
        const radius=e.engage?Math.max(20,w.reach*.77):this.balance.enemy.holdDistance;
        const desired=G.vec(slot,radius),goal={x:p.x+desired.x,y:p.y+desired.y};this.boundGoal(goal,e.radius);
        const dx=goal.x-e.x,dy=goal.y-e.y,n=Math.hypot(dx,dy);
        if(n>4){const speed=(e.engage?(distance>110?52:39):35)*this.balance.enemy.moveSpeed;
          const step=Math.min(n,speed*dt);e.x+=dx/n*step;e.y+=dy/n*step;e.walk+=dt*8;e.moving=true;}
      }
    }else e.face=G.angle(e,p);
    this.bound(e);
  }
  setBalance(raw){
    this.balance=G.normalizeBalance(raw);this.config.balance=G.copy(this.balance);
    this.record('Balance changed; running actions retain their snapshot');
  }
  attackerLimit(){
    const alive=this.enemies.filter(e=>!e.dead).length;
    const automatic=alive<=1?1:alive<=6?2:3;
    return Math.min(alive,this.balance.enemy.maxAttackers||automatic);
  }
  activeAttackers(){return this.enemies.filter(e=>!e.dead&&e.action).length;}
  boundGoal(goal,radius){const b=G.BOUNDS;goal.x=G.clamp(goal.x,b.l+radius,b.r-radius);goal.y=G.clamp(goal.y,b.t+radius,b.b-radius);}
  planPressure(dt){
    for(const e of this.enemies){e.engage=false;if(!e.dead&&!e.action&&e.cooldown<=0)e.waitAge+=dt;}
    if(this.options.passive)return;
    const free=Math.max(0,this.attackerLimit()-this.activeAttackers());
    const score=e=>G.dist(e,this.player)-Math.min(e.waitAge,4)*16;
    const candidates=this.enemies.filter(e=>!e.dead&&!e.action&&e.stun<=0&&e.parried<=0&&e.cooldown<=0);
    candidates.sort((a,b)=>score(a)-score(b)||a.id-b.id);
    for(const e of candidates.slice(0,free))e.engage=true;
  }
  enemyAttack(e){
    if(e.dead||e.action||e.stun>0||e.parried>0||e.cooldown>0||this.time+1e-9<this.nextAttackAt||this.activeAttackers()>=this.attackerLimit())return false;
    const w=G.ENEMY_WEAPONS[e.weapon],tune=this.balance.enemy;let pattern=e.pattern;
    if(pattern==='mixed'){pattern=['one','two','three','thrust'][e.sequence%4];e.sequence++;if(e.weapon==='spear'&&e.sequence%2)pattern='thrust';}
    const thrust=pattern==='thrust',count=thrust?1:({one:1,two:2,three:3}[pattern]||1);
    const wind=(w.wind+(thrust?.22:0))*tune.telegraph,interval=w.interval*tune.telegraph;
    const events=Array.from({length:count},(_,i)=>G.event(wind+i*interval,1,w.reach+(thrust?7:0),{shape:thrust?'thrust':'sector',width:7,arc:1.03,active:.12}));
    e.action={kind:'enemy',style:thrust?'thrust':w.style,t:0,wind,duration:wind+(count-1)*interval+.42,face:e.face,
      events,build:e.weapon,pattern,aimLock:Math.min(tune.trackingLock,wind*.6),rest:tune.recoveryMin+this.rand()*(tune.recoveryMax-tune.recoveryMin)};
    e.state='attack';e.waitAge=0;e.engage=false;this.nextAttackAt=this.time+tune.startGap;
    this.stats.enemyCombos++;this.stats.maxAttackersObserved=Math.max(this.stats.maxAttackersObserved,this.activeAttackers());
    this.record(`Enemy ${e.id} starts ${pattern}; ${this.activeAttackers()}/${this.attackerLimit()} attack slots`);return true;
  }
  receiveHit(e,a){
    const p=this.player;if(p.dead||p.hp<=0||p.invul>0||p.action?.kind==='riposte')return;
    const front=Math.abs(G.angleDiff(G.angle(p,e),p.face))<=1.24;
    if(p.blockHeld&&front&&!p.action){
      if(p.parryWindow>0){
        e.parried=2.0;e.stun=2.0;e.action=null;e.state='parried';p.riposteTarget=e.id;
        p.stamina=Math.min(100,p.stamina+12);this.stats.parries++;this.hitstop=.075;this.shake=1.4;
        this.burst(e.x,e.y-13,'#f6dc96',18);this.fx.push({kind:'parry',x:e.x,y:e.y-12,life:.4,total:.4});
        this.say('PARRY  /  LMB to finish',2);this.record(`Enemy ${e.id} parried`);this.sfx('parry');return;
      }
      if(p.stamina>=this.balance.defense.blockCost||this.options.infinite){if(!this.options.infinite)p.stamina-=this.balance.defense.blockCost;p.staminaDelay=this.balance.defense.regenDelay;this.stats.blocks++;this.burst(p.x,p.y-13,'#c5d0d4',8);this.sfx('block');this.labels.push({x:p.x,y:p.y-32,text:'BLOCK',color:'#b2c7cc',life:.6});return;}
      p.stamina=0;p.stun=.65;p.blockHeld=false;p.parryWindow=0;this.say('Guard broken',1);this.record('Guard broken');
    }
    if(this.options.god){this.labels.push({x:p.x,y:p.y-28,text:'INVUL',color:'#b7be9c',life:.4});return;}
    p.hp=Math.max(0,p.hp-1);p.flash=.16;p.invul=this.balance.defense.hitGrace;this.stats.damageTaken++;
    this.burst(p.x,p.y-13,'#d5907d',12);this.hitstop=.045;this.shake=1.2;this.sfx('hurt');this.record(`Player hit: ${p.hp}/3 HP`);
  }
  hitEnemy(e,damage,angle,push=0,source='steel',stagger=null){
    if(e.dead||damage<=0)return;const dealt=Math.min(e.hp,damage);e.hp=Math.max(0,e.hp-damage);e.flash=.12;this.stats.damageDealt+=dealt;
    const color=G.COLORS[source]||'#e4c78b';
    this.burst(e.x,e.y-13,color,source==='poison'?3:9);this.labels.push({x:e.x+(this.rand()-.5)*9,y:e.y-32,text:damage>=100?'CRITICAL':String(Math.round(damage*10)/10),color,life:.65});
    if(source!=='poison'){this.hitstop=Math.max(this.hitstop,source==='large'||source==='riposte'?.06:.025);this.sfx('hit');}
    if(push){const v=G.vec(angle,push*12);e.kx=v.x;e.ky=v.y;this.shake=Math.max(this.shake,1.8);}
    const hitStagger=stagger===null?(push?.26:0):stagger;
    if(push||hitStagger>0){e.stun=Math.max(e.stun,hitStagger);e.action=null;e.engage=false;e.cooldown=Math.max(e.cooldown,this.balance.enemy.recoveryMin*.5);}
    if(e.hp<=0){
      e.dead=true;e.action=null;this.corpses.push({x:e.x,y:e.y,face:e.face,weapon:e.weapon});this.stats.kills++;
      const p=this.player;if(!p.specialReady){p.charge++;if(p.charge>=3){p.specialReady=true;p.charge=0;this.say('SPECIAL RECHARGED',1.5);this.sfx('ready');}}
      if(p.riposteTarget===e.id)p.riposteTarget=null;this.record(`Enemy ${e.id} defeated by ${source}`);
    }
  }
  burst(x,y,color,count=10){
    for(let i=0;i<count;i++){const a=this.rand()*G.TAU,s=20+this.rand()*53;this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.16+this.rand()*.24,color,size:i%5===0?2:1});}
    if(this.particles.length>350)this.particles.splice(0,this.particles.length-350);
  }
  separate(dt){
    const all=this.enemies.filter(e=>!e.dead&&!e.hookedBy);
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
      const a=all[i],b=all[j],d=G.dist(a,b);if(d>=17)continue;const n=d||1,dx=(b.x-a.x)/n||1,dy=(b.y-a.y)/n,amount=(17-d)*.36;
      a.x-=dx*amount;a.y-=dy*amount;b.x+=dx*amount;b.y+=dy*amount;this.bound(a);this.bound(b);
    }
    const p=this.player;
    if(p.action?.kind==='dodge'||p.action?.kind==='riposte'||p.action?.style==='charge')return;
    for(const e of all){const d=G.dist(e,p);if(d<14&&d>.01){const amount=(14-d)*.5,dx=(p.x-e.x)/d,dy=(p.y-e.y)/d;p.x+=dx*amount;p.y+=dy*amount;e.x-=dx*amount;e.y-=dy*amount;this.bound(e);}}
    this.bound(p);
  }
  report(){return {project:'Grimforge',version:G.VERSION,config:G.copy(this.config),balance:G.balancePack(this.balance),status:this.status,stats:{...this.stats,time:+this.time.toFixed(2)},log:this.log};}
 }
 G.Simulation=Simulation;G.STEP=STEP;
})();
