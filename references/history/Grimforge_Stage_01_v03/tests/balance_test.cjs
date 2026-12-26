/* Balance regression tests. Run: node tests/balance_test.cjs. No external packages. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
for(const name of ['data.js','tuning.js','simulation.js'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../source',name),'utf8'));
const G=GF,results=[];
function test(name,fn){try{fn();results.push({name,result:'PASS'});console.log('PASS',name);}catch(e){results.push({name,result:'FAIL',error:e.message});console.error('FAIL',name,e.stack);process.exitCode=1;}}
function sim(count=1,weapon='medium',passive=true){const c=G.freshDefaults();c.count=count;c.weapon=weapon;c.options.passive=passive;c.options.sound=false;const s=new G.Simulation(c);s.start();return s;}
function step(s,seconds){for(let n=0;n<seconds/G.STEP;n++)s.step();}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const [count,limit] of [[1,1],[2,2],[3,2],[4,2],[6,2],[7,3],[9,3]])test(`Auto attack cap: ${count} foes -> ${limit}`,()=>assert.equal(sim(count).attackerLimit(),limit));
for(const count of [1,3,6,9])test(`Natural AI honors cap with ${count} foes for 45 seconds`,()=>{
 const s=sim(count,'medium',false);s.options.god=true;const cap=s.attackerLimit();
 for(let n=0;n<45/G.STEP;n++){s.step();assert.ok(s.activeAttackers()<=cap);}
 assert.ok(s.stats.enemyCombos>=3,`AI must attack, not just stay within the cap: ${s.stats.enemyCombos}`);
 assert.ok(s.stats.maxAttackersObserved>=1);
 if(count>1)assert.ok(s.stats.maxAttackersObserved>=2,'group encounters must still allow overlapping attacks');
});
test('Nine foes can still surround the player while only three engage',()=>{
 const s=sim(9,'medium',false);s.options.god=true;s.player.x=320;s.player.y=200;step(s,20);
 const es=s.enemies.filter(e=>!e.action&&!e.engage);
 assert.ok(es.length>=4);assert.ok(es.filter(e=>G.dist(e,s.player)>50).length>=3);
 assert.ok(s.enemies.some(e=>e.x<s.player.x));assert.ok(s.enemies.some(e=>e.x>s.player.x));
});
test('A global start gap prevents same-frame synchronized commitments',()=>{
 const s=sim(4);s.enemies.forEach(e=>e.cooldown=0);assert.ok(s.enemyAttack(s.enemies[0]));assert.equal(s.enemyAttack(s.enemies[1]),false);
 s.time+=.31;assert.equal(s.enemyAttack(s.enemies[1]),false);s.time+=.02;assert.ok(s.enemyAttack(s.enemies[1]));
});
test('Lowering cap preserves committed attacks but denies new commitments',()=>{
 const s=sim(4);s.balance.enemy.startGap=0;s.enemies.forEach(e=>e.cooldown=0);s.enemyAttack(s.enemies[0]);s.enemyAttack(s.enemies[1]);
 const a=s.enemies[0].action,b=s.enemies[1].action,t=G.copy(s.balance);t.enemy.maxAttackers=1;s.setBalance(t);
 assert.equal(s.enemies[0].action,a);assert.equal(s.enemies[1].action,b);assert.equal(s.enemyAttack(s.enemies[2]),false);
 step(s,3);assert.ok(s.activeAttackers()<=1);
});
test('Cooldown after a combo is bounded by 1.2-2.0 seconds',()=>{
 const s=sim();const e=s.enemies[0];e.cooldown=0;assert.ok(s.enemyAttack(e));const rest=e.action.rest;assert.ok(rest>=1.2&&rest<=2);
 while(e.action)s.step();close(e.cooldown,rest);
});
for(const [weapon,pattern,wind] of [['short','one',.55],['medium','one',.65],['unarmed','one',.45],['spear','thrust',.95]])test(`${weapon} ${pattern} telegraph is ${wind}s`,()=>{
 const s=sim(),e=s.enemies[0];e.weapon=weapon;e.pattern=pattern;e.cooldown=0;s.enemyAttack(e);close(e.action.wind,wind);
});
test('A committed enemy stops tracking 240 ms before impact',()=>{
 const s=sim();const e=s.enemies[0];e.cooldown=0;e.face=G.angle(e,s.player);s.enemyAttack(e);e.action.t=e.action.wind-.20;
 const face=e.action.face;s.player.x=e.x;s.player.y=e.y+70;s.advanceEnemy(e,G.STEP);close(e.action.face,face);
});
test('Passive targets never acquire natural attack commitments',()=>{const s=sim(9);step(s,30);assert.equal(s.stats.enemyCombos,0);});
test('Idle player is still defeated without training overrides',()=>{const s=sim(1,'medium',false);step(s,30);assert.equal(s.status,'defeat');assert.equal(s.stats.damageTaken,3);});
test('A 320 ms hit grace prevents same-frame HP deletion',()=>{
 const s=sim(3);for(const e of s.enemies){e.x=s.player.x+20;e.y=s.player.y;}s.receiveHit(s.enemies[0],{});s.receiveHit(s.enemies[1],{});assert.equal(s.player.hp,2);
 step(s,.37);s.receiveHit(s.enemies[2],{});assert.equal(s.player.hp,1);
});
test('Block and dodge costs are 18 and 15',()=>{const s=sim();const e=s.enemies[0];e.x=s.player.x+20;e.y=s.player.y;s.player.face=0;s.beginBlock();s.player.parryWindow=0;s.receiveHit(e,{});close(s.player.stamina,82);s.dodge();close(s.player.stamina,67);});
test('Parry window is 200 ms without removing cooldown',()=>{const s=sim();s.beginBlock();close(s.player.parryWindow,.2);close(s.player.parryCooldown,.56);});
test('Small, medium and large light damage and stamina contracts stay unchanged',()=>{for(const [id,d,c] of [['short',20,20],['medium',34,100/3],['large',50,50]]){const w=G.weaponFor(G.freshBalance(),id);close(w.damage,d);close(w.cost,c);}});
test('Two-contact costs follow the revised dual-wield contract',()=>{const b=G.freshBalance();close(G.weaponFor(b,'twinblade').cost,40);close(G.weaponFor(b,'power').cost,100/3);for(const id of ['twinblade','power'])close(G.weaponSummary(b,id).damage,40);});
test('Twinblade special has a 100-damage budget at either contact count',()=>{for(const n of [8,16]){const a=G.makeAttack('twinblade',true,0,n);assert.equal(a.events.length,n);close(a.events.reduce((sum,e)=>sum+e.damage,0),100);}});
test('Twinblade full special actually deals 100 physical damage, not 320',()=>{
 const s=sim(2,'twinblade');s.options.infinite=true;s.player.x=200;s.player.y=200;
 const e=s.enemies[0];e.hp=1000;e.x=210;e.y=200;s.enemies[1].x=580;s.attack(true);
 for(let n=0;n<350;n++){e.x=s.player.x+20;e.y=s.player.y;s.step();}
 close(e.hp,900);
});
test('Reach-focused builds have explicit stamina/commitment costs',()=>{const b=G.freshBalance(),h=G.weaponFor(b,'halberd'),c=G.weaponFor(b,'chain');assert.equal(h.cost,40);assert.equal(c.cost,24);assert.ok(h.duration>G.weaponFor(b,'medium').duration);assert.ok(c.duration>G.weaponFor(b,'short').duration);});
for(const [weapon,bonus] of [['short',20],['medium',30],['large',40]])test(`${weapon} fire bonus is ${bonus} and radius stays fixed`,()=>{const s=sim(1,weapon);s.player.element='fire';s.attack(true);step(s,.8);const p=s.projectiles[0];assert.ok(p);close(p.damage,bonus);const r=p.radius;step(s,.3);close(p.radius,r);});
test('Zero rune strength removes fire damage projectile',()=>{const s=sim();s.balance.runes.power=0;s.player.element='fire';s.attack(true);step(s,.8);assert.equal(s.projectiles.length,0);});
test('Live damage changes do not rewrite a running action',()=>{const s=sim();s.attack();const action=s.player.action,t=G.copy(s.balance);t.weapons.medium.damage=46;t.weapons.medium.wind=.4;s.setBalance(t);assert.equal(s.player.action,action);close(action.events[0].damage,34);close(action.wind,.25);while(s.player.action)s.step();s.player.stamina=100;s.attack();close(s.player.action.events[0].damage,46);close(s.player.action.wind,.4);});
test('Live enemy tuning leaves current telegraph immutable',()=>{const s=sim(),e=s.enemies[0];e.cooldown=0;s.enemyAttack(e);const wind=e.action.wind,t=G.copy(s.balance);t.enemy.telegraph=2;s.setBalance(t);close(e.action.wind,wind);});
test('Per-weapon timing reaches actual events and total committed duration',()=>{const b=G.freshBalance();b.weapons.medium.wind=.4;b.weapons.medium.active=.2;b.weapons.medium.recovery=.5;const a=G.makeAttack('medium',false,0,16,b);close(a.wind,.4);close(a.events[0].active,.2);close(a.duration,1.1);});
test('Per-weapon reach updates collision and visual length together',()=>{const b=G.freshBalance();b.weapons.medium.reach=78;const w=G.weaponFor(b,'medium'),a=G.makeAttack('medium',false,0,16,b);close(a.events[0].reach,78);close(w.length,62);});
test('Chain tuning reaches outbound and returning damage',()=>{const s=sim(2,'chain');s.player.x=180;s.player.y=200;const e=s.enemies[0];e.x=310;e.y=200;s.enemies[1].x=580;s.balance.weapons.chain.damage=30;s.attack(true);while(s.player.action||s.hitstop>0)s.step();close(e.hp,40);});
test('Each weapon summary matches its constructed attacks',()=>{const b=G.freshBalance();for(const id of Object.keys(G.WEAPONS)){const a=G.makeAttack(id,false,0,16,b),v=G.weaponSummary(b,id);close(v.damage,a.events.reduce((s,e)=>s+e.damage,0));close(v.cycle,a.duration);}});
test('Unarmed remains twice as fast as short at baseline',()=>{const b=G.freshBalance();close(G.weaponFor(b,'unarmed').duration*2,G.weaponFor(b,'short').duration);});
test('Gentler preset changes pressure, not customized weapons or defense',()=>{const b=G.freshBalance();b.weapons.medium.damage=42;b.defense.parryWindow=.25;const p=G.pressurePreset('gentle',b);close(p.enemy.maxAttackers,1);close(p.weapons.medium.damage,42);close(p.defense.parryWindow,.25);});
test('Balance JSON export/import round trips all settings',()=>{const b=G.freshBalance();b.weapons.chain.reach=80;assert.deepEqual(G.importBalance(JSON.parse(JSON.stringify(G.balancePack(b)))),b);});
test('Invalid numeric imports are rejected, not silently applied',()=>{for(const n of [NaN,Infinity,-3,'fast',null]){const p=G.balancePack(G.freshBalance());p.balance.enemy.telegraph=n;assert.throws(()=>G.importBalance(p));}});
test('Malformed and wrong-schema balance documents are rejected',()=>{for(const p of [null,[],{}, {project:'Other'}, {project:'Grimforge',schema:'grimforge-balance-v2',version:1,balance:{}}])assert.throws(()=>G.importBalance(p));});
test('Rest max below rest min is rejected on import',()=>{const p=G.balancePack(G.freshBalance());p.balance.enemy.recoveryMin=2;p.balance.enemy.recoveryMax=1;assert.throws(()=>G.importBalance(p));});
test('Fractional attacker caps are rejected',()=>{const p=G.balancePack(G.freshBalance());p.balance.enemy.maxAttackers=1.5;assert.throws(()=>G.importBalance(p));});
test('Unknown or prototype-like input fields cannot pollute config',()=>{const p=G.balancePack(G.freshBalance());p.balance=JSON.parse(JSON.stringify(p.balance).replace('{','{"__proto__":{"polluted":true},'));const out=G.importBalance(p);assert.equal({}.polluted,undefined);assert.equal(out.polluted,undefined);});
test('Session report includes actual tuning and peak enemy pressure',()=>{const s=sim(3);const b=G.copy(s.balance);b.enemy.maxAttackers=1;s.setBalance(b);s.enemies[0].cooldown=0;s.enemyAttack(s.enemies[0]);const r=s.report();close(r.config.balance.enemy.maxAttackers,1);assert.deepEqual(G.importBalance(r.balance),b);assert.equal(r.stats.maxAttackersObserved,1);});
test('Fresh balances do not share mutable nested records',()=>{const a=G.freshBalance(),b=G.freshBalance();a.weapons.short.damage=99;assert.equal(b.weapons.short.damage,20);});
const passed=results.filter(r=>r.result==='PASS').length;console.log(`\n${passed}/${results.length} balance checks passed.`);
fs.writeFileSync(path.join(__dirname,'balance_results.json'),JSON.stringify({passed,total:results.length,results},null,2));
