/* Validated balance records. Pure data helpers; no DOM, rendering or storage dependencies. */
'use strict';
(() => {
  const G=window.GF;
  const weaponDefaults={};
  for(const [id,w] of Object.entries(G.WEAPONS))weaponDefaults[id]={
    damage:w.damage,reach:w.reach,cost:w.cost,wind:w.wind,active:w.active,recovery:w.recovery,
    knockback:id==='large'?22:0,stagger:id==='large'?.26:0,specialCost:w.specialCost,specialScale:1
  };
  G.BALANCE_DEFAULTS={
    enemy:{maxAttackers:0,telegraph:1,recoveryMin:1.2,recoveryMax:2,startGap:.32,moveSpeed:1,holdDistance:84,trackingLock:.24},
    defense:{parryWindow:.20,blockCost:18,dodgeCost:15,regen:38,regenDelay:.35,hitGrace:.32},
    runes:{power:1},abilities:{chainRange:184,hookDamage:15,pullDamage:25,pullStagger:1.1,lightningDamage:15,lightningStagger:1.25},weapons:weaponDefaults
  };
  // [minimum, maximum, step, label, unit]. UI and import validation share these limits.
  G.TUNING_FIELDS={
    enemy:{
      maxAttackers:[0,9,1,'Maximum attackers','0 = auto'],
      telegraph:[.6,2,.05,'Telegraph time','x'],
      recoveryMin:[.4,3,.05,'Rest after combo: min','s'],
      recoveryMax:[.4,4,.05,'Rest after combo: max','s'],
      startGap:[0,1,.01,'Gap between new attacks','s'],
      moveSpeed:[.5,1.5,.05,'Approach speed','x'],
      holdDistance:[45,130,1,'Waiting distance','px'],
      trackingLock:[.12,.4,.01,'Aim locks before impact','s']
    },
    defense:{
      parryWindow:[.08,.35,.005,'Parry window','s'],blockCost:[5,40,1,'Block stamina',''],
      dodgeCost:[5,35,1,'Dodge stamina',''],regen:[15,70,1,'Stamina recovery','/ s'],
      regenDelay:[.2,1.4,.05,'Recovery delay','s'],hitGrace:[.14,.6,.01,'Protection after a hit','s']
    },
    weapons:{
      damage:[5,100,1,'Damage per contact',''],reach:[14,100,1,'Reach','px'],cost:[5,70,1,'Light attack stamina',''],
      wind:[.04,.8,.005,'Anticipation','s'],active:[.04,.6,.005,'Active time per contact','s'],
      recovery:[.08,.8,.005,'Recovery after last contact','s'],knockback:[0,40,1,'Knockback',''],
      stagger:[0,.6,.01,'Hit stagger','s'],specialCost:[10,90,1,'Special stamina',''],
      specialScale:[.25,2,.05,'Special damage','x']
    },
    runes:{power:[0,2,.05,'Elemental bonus strength','x']},
    abilities:{chainRange:[80,320,1,'Chain throw reach','units'],hookDamage:[0,60,1,'Hook contact damage',''],pullDamage:[0,80,1,'Pull arrival damage',''],pullStagger:[.3,3,.05,'Pull arrival stagger','s'],lightningDamage:[0,100,1,'Shockwave damage per enemy',''],lightningStagger:[.3,3,.05,'Shockwave stagger','s']}
  };
  G.freshBalance=()=>G.copy(G.BALANCE_DEFAULTS);
  const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  G.normalizeBalance=(raw,strict=false)=>{
    const out=G.freshBalance();
    if(!obj(raw)){if(strict)throw Error('Balance settings must be an object.');return out;}
    function group(source,target,fields,path){
      if(source===undefined)return;
      if(!obj(source)){if(strict)throw Error(`${path} must be an object.`);return;}
      for(const [key,range] of Object.entries(fields)){
        if(!Object.prototype.hasOwnProperty.call(source,key))continue;
        const n=source[key];
        if(typeof n!=='number'||!Number.isFinite(n)){if(strict)throw Error(`${path}.${key} must be a finite number.`);continue;}
        if(strict&&(n<range[0]||n>range[1]||(key==='maxAttackers'&&!Number.isInteger(n))))throw Error(`${path}.${key} is outside the allowed range.`);
        target[key]=G.clamp(n,range[0],range[1]);if(key==='maxAttackers')target[key]=Math.round(target[key]);
      }
    }
    for(const name of ['enemy','defense','runes','abilities'])group(raw[name],out[name],G.TUNING_FIELDS[name],name);
    if(raw.weapons!==undefined&&!obj(raw.weapons)){if(strict)throw Error('weapons must be an object.');}
    else for(const id of Object.keys(G.WEAPONS))group(raw.weapons?.[id],out.weapons[id],G.TUNING_FIELDS.weapons,`weapons.${id}`);
    if(out.enemy.recoveryMax<out.enemy.recoveryMin){
      if(strict)throw Error('Maximum rest must not be less than minimum rest.');
      out.enemy.recoveryMax=out.enemy.recoveryMin;
    }
    return out;
  };
  G.weaponFor=(balance,id)=>{
    const base=G.WEAPONS[id],t=(balance||G.BALANCE_DEFAULTS).weapons[id];
    if(!base)throw Error('Unknown weapon build.');
    const w={...base,...t};w.gap=base.gap?Math.max(base.gap,w.active+.035):0;
    w.duration=w.wind+w.active+w.recovery+w.gap;
    w.length=base.length*(w.reach/base.reach);
    return w;
  };
  G.pressurePreset=(name,balance)=>{
    const out=G.normalizeBalance(balance);out.enemy=G.copy(G.BALANCE_DEFAULTS.enemy);
    if(name==='gentle')Object.assign(out.enemy,{maxAttackers:1,telegraph:1.15,recoveryMin:1.6,recoveryMax:2.3,startGap:.50,moveSpeed:.9});
    else if(name==='intense')Object.assign(out.enemy,{telegraph:.9,recoveryMin:.9,recoveryMax:1.4,startGap:.2,moveSpeed:1.05});
    else if(name!=='balanced')throw Error('Unknown pressure preset.');
    return out;
  };
  G.balancePack=balance=>({project:'Grimforge',schema:'grimforge-balance-v3',version:1,build:G.VERSION,balance:G.normalizeBalance(balance)});
  G.importBalance=pack=>{
    if(!obj(pack)||pack.project!=='Grimforge'||!['grimforge-balance-v2','grimforge-balance-v3'].includes(pack.schema)||pack.version!==1)throw Error('Choose a Grimforge v0.2 or v0.3 balance JSON file.');
    if(!obj(pack.balance)||!obj(pack.balance.enemy)||!obj(pack.balance.defense)||!obj(pack.balance.weapons))throw Error('The balance file is missing required groups.');
    return G.normalizeBalance(pack.balance,true);
  };
  G.weaponSummary=(balance,id,contacts=16)=>{
    const w=G.weaponFor(balance,id),a=G.makeAttack(id,false,0,contacts,balance),sp=G.makeAttack(id,true,0,contacts,balance);
    const damage=a.events.reduce((n,e)=>n+e.damage,0),special=sp.events.reduce((n,e)=>n+e.damage,0)+(id==='chain'?sp.pullDamage:0);
    return {contacts:a.events.length,hitsToKill:Math.ceil((100-1e-8)/w.damage),actionsToKill:Math.ceil((100-1e-8)/damage),
      attacksPerBar:Math.floor((100+1e-8)/w.cost),damage,cycle:w.duration,dps:damage/w.duration,special};
  };
  G.DEFAULTS.balance=G.freshBalance();
})();
