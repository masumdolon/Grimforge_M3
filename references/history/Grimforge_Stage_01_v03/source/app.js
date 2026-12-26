/* Grimforge: browser input, developer UI, optional synthesized sound and fixed-step loop. */
'use strict';
(() => {
 const G=window.GF, $=id=>document.getElementById(id);
 class AudioEngine {
   constructor(){this.ctx=null;this.enabled=true;this.last={};}
   unlock(){
     if(!this.enabled)return;
     try{if(!this.ctx)this.ctx=new(window.AudioContext||window.webkitAudioContext)();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch(_){this.enabled=false;}
   }
   play(name){
     if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
     const ctx=this.ctx,t=ctx.currentTime;if((this.last[name]||-1)+.035>t)return;this.last[name]=t;
     const voices={hit:[110,52,.13,.065,'triangle'],swing:[250,80,.12,.025,'sawtooth'],enemySwing:[190,70,.1,.014,'triangle'],heavy:[135,38,.23,.045,'sawtooth'],punch:[145,64,.09,.03,'triangle'],parry:[1150,760,.26,.05,'triangle'],block:[730,190,.12,.03,'square'],riposte:[170,36,.28,.09,'triangle'],hurt:[85,32,.20,.07,'sawtooth'],dodge:[180,75,.13,.018,'sine'],fire:[95,45,.35,.038,'sawtooth'],lightning:[870,170,.2,.03,'sawtooth'],ready:[470,940,.20,.03,'sine'],clear:[440,880,.45,.025,'sine'],defeat:[130,45,.6,.03,'sine'],deny:[120,90,.09,.018,'sine']};
     const [start,end,duration,volume,type]=voices[name]||voices.hit;
     try{
       const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
       gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(volume,t+.006);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
       osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+duration+.01);
     }catch(_){/* Audio is optional; combat must not depend on a device's sound policy. */}
   }
 }
 G.audio=new AudioEngine();
 function normalize(raw){
   const config=G.freshDefaults();
   if(!raw||typeof raw!=='object')return config;
   if(G.WEAPONS[raw.weapon])config.weapon=raw.weapon;
   if(G.COLORS[raw.element])config.element=raw.element;
   if(Number.isInteger(raw.count))config.count=G.clamp(raw.count,1,9);
   if(Array.isArray(raw.enemies))for(let i=0;i<9;i++){
     const e=raw.enemies[i];if(!e)continue;
     if(G.ENEMY_WEAPONS[e.weapon])config.enemies[i].weapon=e.weapon;
     if(['mixed','one','two','three','thrust'].includes(e.pattern))config.enemies[i].pattern=e.pattern;
   }
   if(raw.options)for(const k in config.options){
     if(typeof config.options[k]==='boolean'&&typeof raw.options[k]==='boolean')config.options[k]=raw.options[k];
   }
   if([1,.75,.5].includes(raw.options?.speed))config.options.speed=raw.options.speed;
   if([8,16].includes(raw.options?.twinContacts))config.options.twinContacts=raw.options.twinContacts;
   config.balance=G.normalizeBalance(raw.balance);config.camera=G.normalizeCamera(raw.camera);
   return config;
 }
 let config=G.freshDefaults();
 try{config=normalize(JSON.parse(localStorage.getItem('grimforge_developer_v3')||'null'));}catch(_){/* File storage can be restricted; in-memory settings remain available. */}
 G.config=config;G.sim=new G.Simulation(config);G.renderer=new G.Renderer($('stage'));config.camera=G.normalizeCamera(config.camera);G.renderer.setCamera(config.camera);G.manual=false;
 const canvas=$('stage'),keys=new Set();let dirty=false;
 function store(){let saved=false;try{localStorage.setItem('grimforge_developer_v3',JSON.stringify(config));saved=true;}catch(_){}
   const note=$('save-status');if(note)note.textContent=saved?'Saved in this browser. Export JSON for a portable backup.':'In-memory settings only. Export JSON before closing this tab.';return saved;}
 function markDirty(){dirty=true;$('dirty-dot').classList.add('visible');$('deploy-note').textContent='Changes apply on deployment; current fight is unchanged.';store();}
 function renderEnemyRows(){
   $('enemy-count').value=config.count;$('enemy-count-value').textContent=String(config.count).padStart(2,'0');
   const list=$('enemy-list');list.replaceChildren();
   for(let i=0;i<config.count;i++){
     const row=document.createElement('div');row.className='enemy-row';
     const badge=document.createElement('span');badge.className='enemy-num';badge.textContent=String(i+1).padStart(2,'0');row.appendChild(badge);
     for(const type of ['weapon','pattern']){
       const wrap=document.createElement('div');wrap.className='select-wrap';const select=document.createElement('select');
       select.id=`enemy-${i}-${type}`;select.setAttribute('aria-label',`Enemy ${i+1} ${type}`);
       const choices=type==='weapon'?Object.entries(G.ENEMY_WEAPONS).map(([k,w])=>[k,w.label]):[['mixed','Mixed'],['one','1 slash'],['two','2 slashes'],['three','3 slashes'],['thrust','Thrust']];
       for(const [value,label]of choices){const option=document.createElement('option');option.value=value;option.textContent=label;select.appendChild(option);}
       select.value=config.enemies[i][type];select.addEventListener('change',()=>{config.enemies[i][type]=select.value;markDirty();});wrap.appendChild(select);row.appendChild(wrap);
     }
     list.appendChild(row);
   }
 }
 function renderLoadout(){
   const w=G.weaponFor(config.balance,config.weapon);$('weapon').value=config.weapon;$('element').value=config.element;$('element').disabled=config.weapon==='unarmed';
   $('composition').textContent=`${w.blade}  /  ${w.handle}`;$('damage-stat').textContent=w.damage;$('reach-stat').textContent=w.reach;$('cost-stat').textContent=Number(w.cost.toFixed(1));
   $('ability-name').textContent=w.special;$('ability-description').textContent=w.description+' Physical total: '+Number(G.weaponSummary(config.balance,config.weapon,config.options.twinContacts).special.toFixed(1))+' if all contacts land.';
   if(config.weapon==='twinblade')$('ability-description').textContent=`Two advancing rotations, ${config.options.twinContacts/2} contacts each. ${Math.round(G.weaponSummary(config.balance,'twinblade',config.options.twinContacts).special)} total physical damage if all connect.`;
   const notes={steel:'Runes enhance the special; ordinary strikes keep base damage.',fire:'Fire adds a travelling crescent. Radius is fixed during flight and scales only with blade size.',lightning:'F becomes a room-wide shockwave: damage and stagger to every living enemy. No melee contact is required.',poison:`Special contacts apply ${Number((21*config.balance.runes.power).toFixed(1))} poison damage over three seconds.`};
   $('rune-note').textContent='Starts ready. After use, defeat three enemies to recharge. '+(config.weapon==='unarmed'?'Jab, cross, hook, uppercut. Twice the short-sword attack rate.':notes[config.element]);
   if(config.element==='lightning'&&config.weapon!=='unarmed'){$('ability-name').textContent='Storm pulse';$('ability-description').textContent=`Room-wide shockwave. ${config.balance.abilities.lightningDamage*config.balance.runes.power} damage and ${config.balance.abilities.lightningStagger}s stagger to every living enemy. Replaces this loadout's F action.`;}
   renderWeaponPreview();
 }
 function renderWeaponPreview(){
   const c=$('weapon-preview').getContext('2d');c.clearRect(0,0,240,76);c.imageSmoothingEnabled=false;
   const type=config.weapon,el=config.element,w=G.weaponFor(config.balance,config.weapon);
   c.strokeStyle='#3b4946';c.lineWidth=1;c.beginPath();c.ellipse(120,48,45,9,0,0,G.TAU);c.stroke();
   c.save();c.translate(120,35);const previewScale=1.35*Math.min(1,55/Math.max(1,w.length));c.scale(previewScale,previewScale);
   if(type==='unarmed'){
     for(const x of [-12,6]){G.renderer.rect(c,x,-5,10,11,'#293e48');G.renderer.rect(c,x+1,-5,8,5,'#9bafb1');G.renderer.rect(c,x+2,1,6,4,'#667f8a');G.renderer.rect(c,x+1,-6,8,1,'#d0d9ce');}
   }else if(type==='power'){
     G.renderer.weaponGlyph(c,{x:-18,y:12},-.72,'short',el,w.length);G.renderer.weaponGlyph(c,{x:14,y:12},-2.40,'short',el,w.length);
   }else if(type==='chain'){
     G.renderer.line(c,[{x:-30,y:6},{x:-23,y:13},{x:-14,y:14},{x:-5,y:8},{x:5,y:5}],'#a7b6ad',1);G.renderer.weaponGlyph(c,{x:5,y:5},-.3,'short',el,w.length);
   }else G.renderer.weaponGlyph(c,{x:type==='twinblade'?0:-14,y:8},-.46,type,el,w.length);
   c.restore();
 }
 function deploy(){
   clearInput();store();G.sim.reset(config);G.sim.start();G.audio.enabled=config.options.sound;G.audio.unlock();
   dirty=false;$('dirty-dot').classList.remove('visible');$('deploy-note').textContent='Loadout and enemies reset on deployment.';
   canvas.focus({preventScroll:true});updateUI();
 }
 function clearInput(){keys.clear();G.sim.input={x:0,y:0,light:false,block:false};G.sim.pending={};G.sim.player.parryWindow=0;}
 function movement(){const v=G.renderer.inputVector((keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0));G.sim.input.x=v.x;G.sim.input.y=v.y;}
 function pause(){if(G.sim.status!=='active')return;G.sim.setPaused(!G.sim.paused);clearInput();updateUI();}
 function setTab(name){
   if(name==='balance'&&G.sim.status==='active'){G.sim.setPaused(true);clearInput();updateUI();}
   document.querySelectorAll('.tab').forEach(el=>{el.setAttribute('aria-selected',String(el.dataset.tab===name));el.tabIndex=el.dataset.tab===name?0:-1;});
   document.querySelectorAll('.panel').forEach(el=>el.classList.toggle('active',el.id===`panel-${name}`));
 }
 document.querySelectorAll('.tab').forEach(el=>el.addEventListener('click',()=>setTab(el.dataset.tab)));
 $('weapon').addEventListener('change',()=>{config.weapon=$('weapon').value;if(config.weapon==='unarmed')config.element='steel';renderLoadout();if(G.tuningUI)G.tuningUI.selectWeapon(config.weapon);markDirty();});
 $('element').addEventListener('change',()=>{config.element=$('element').value;renderLoadout();markDirty();});
 $('enemy-count').addEventListener('input',()=>{config.count=Number($('enemy-count').value);renderEnemyRows();markDirty();});
 $('mixed-preset').addEventListener('click',()=>{for(let i=0;i<9;i++)config.enemies[i]={weapon:['short','spear','medium','unarmed'][i%4],pattern:'mixed'};renderEnemyRows();markDirty();});
 $('duel-preset').addEventListener('click',()=>{config.count=1;config.enemies[0]={weapon:'short',pattern:'one'};config.options.passive=false;$('opt-passive').checked=false;G.sim.options.passive=false;renderEnemyRows();markDirty();});
 for(const option of ['hitboxes','telegraphs','shake','god','infinite','passive']){
   const input=$(`opt-${option}`);input.checked=config.options[option];input.addEventListener('change',()=>{config.options[option]=input.checked;G.sim.options[option]=input.checked;store();});
 }
 $('speed').value=config.options.speed;$('speed').addEventListener('change',()=>{config.options.speed=Number($('speed').value);G.sim.options.speed=config.options.speed;store();});
 $('twin-contacts').value=config.options.twinContacts;$('twin-contacts').addEventListener('change',()=>{config.options.twinContacts=Number($('twin-contacts').value);G.sim.options.twinContacts=config.options.twinContacts;renderLoadout();store();});
 $('deploy-btn').addEventListener('click',deploy);$('pause-btn').addEventListener('click',()=>{pause();canvas.focus({preventScroll:true});});
 $('sound-btn').addEventListener('click',()=>{config.options.sound=!config.options.sound;G.sim.options.sound=config.options.sound;G.audio.enabled=config.options.sound;G.audio.unlock();store();updateUI();canvas.focus({preventScroll:true});});
 $('fullscreen-btn').addEventListener('click',async()=>{
   try{if(document.fullscreenElement){await document.exitFullscreen();}else if($('viewport').requestFullscreen){await $('viewport').requestFullscreen();}else G.sim.say('Full screen is not available in this browser.',2);}catch(_){G.sim.say('Full screen was blocked. The normal view still works.',2);}
   canvas.focus({preventScroll:true});
 });
 $('refill-btn').addEventListener('click',()=>{
   const p=G.sim.player;if(p.dead){G.sim.say('Restart to revive the player.',2);$('deploy-note').textContent='Player defeated: deploy again to revive.';return;}
   p.hp=3;p.stamina=100;p.specialReady=true;p.charge=0;G.sim.say('Developer refill',1.5);G.sim.record('Developer refill used');canvas.focus({preventScroll:true});
 });
 $('report-btn').addEventListener('click',()=>{
   const blob=new Blob([JSON.stringify(G.sim.report(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='grimforge_session_report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 let helpWasPaused=false,lastFocused=null;
 function showHelp(){lastFocused=document.activeElement;helpWasPaused=G.sim.paused;G.sim.setPaused(true);clearInput();$('help').classList.add('open');$('close-help').focus();updateUI();}
 function hideHelp(){$('help').classList.remove('open');G.sim.setPaused(helpWasPaused);(lastFocused||canvas).focus({preventScroll:true});updateUI();}
 $('help-btn').addEventListener('click',showHelp);$('close-help').addEventListener('click',hideHelp);
 $('help').addEventListener('click',e=>{if(e.target===$('help'))hideHelp();});
 window.addEventListener('keydown',e=>{
   if($('help').classList.contains('open')){if(e.code==='Escape')hideHelp();if(e.code==='Tab'){e.preventDefault();$('close-help').focus();}return;}
   const form=['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName);
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(form&&e.code!=='Escape')return;
   const relevant=['KeyW','KeyA','KeyS','KeyD','KeyF','Space','KeyR','KeyP','Escape','Enter'];
   if(!relevant.includes(e.code))return;e.preventDefault();
   if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat)pause();return;}
   if(e.code==='KeyR'||e.code==='Enter'){if(!e.repeat)deploy();return;}
   keys.add(e.code);movement();if(G.sim.paused)return;
   if(e.code==='Space'&&!e.repeat)G.sim.press('dodge');
   if(e.code==='KeyF'&&!e.repeat)G.sim.press('special');
 });
 window.addEventListener('keyup',e=>{keys.delete(e.code);movement();});
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0&&e.button!==2)return;if(e.altKey)return;e.preventDefault();canvas.focus({preventScroll:true});G.audio.unlock();
   if(G.sim.paused||G.sim.status!=='active')return;
   if(e.button===0){G.sim.input.light=true;G.sim.press('light');}
   else {if(!G.sim.input.block)G.sim.press('block');G.sim.input.block=true;}
 });
 window.addEventListener('pointerup',e=>{if(e.button===0)G.sim.input.light=false;if(e.button===2)G.sim.input.block=false;});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('dragstart',e=>e.preventDefault());
 window.addEventListener('blur',()=>{clearInput();if(G.sim.status==='active')G.sim.setPaused(true);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(G.sim.status==='active')G.sim.setPaused(true);}});
 window.addEventListener('error',e=>{const box=$('error-box');box.style.display='block';box.textContent=`The prototype encountered an error: ${e.message}\nPlease include this text with your feedback.`;});
 function updateUI(){
   const s=G.sim,p=s.player;
   $('hp-value').textContent=p.hp;$('stamina-value').textContent=Math.ceil(p.stamina);$('kills-value').textContent=s.stats.kills;$('kills-total').textContent=`/ ${s.enemies.length}`;
   $('special-value').textContent=p.specialReady?'READY':`${p.charge} / 3`;$('special-detail').textContent=p.specialReady?'[F]':'defeats';
   $('special-value').style.color=p.specialReady?'#d5bd89':'#869995';
   const statuses={ready:['SYSTEM READY','AWAITING DEPLOYMENT'],active:['ENCOUNTER LIVE','COMBAT ACTIVE'],clear:['CHAMBER CLEAR','ENCOUNTER COMPLETE'],defeat:['PLAYER DOWN','AWAITING REDEPLOYMENT']};
   const value=s.paused?['SIMULATION PAUSED','PAUSED']:(statuses[s.status]||statuses.ready);
   $('global-status').textContent=value[0];$('live-status').textContent=value[1];$('pause-btn').textContent=s.paused?'Resume [P]':'Pause [P]';
   $('balance-resume').disabled=s.status!=='active';
   $('pressure-status').textContent=`${s.activeAttackers()} / ${s.attackerLimit()} ATTACKING`;
   $('sound-btn').textContent=config.options.sound?'Sound on':'Sound off';$('sound-btn').setAttribute('aria-pressed',String(config.options.sound));
   $('deploy-btn').innerHTML=(s.status==='ready'?'DEPLOY ENCOUNTER':'APPLY & RESTART')+' <span>ENTER &#8629;</span>';
 }
 renderEnemyRows();renderLoadout();updateUI();G.audio.enabled=config.options.sound;
 let last=performance.now(),accumulator=0,frames=0,measure=last,uiTime=0;
 function frame(now){
   const elapsed=Math.min((now-last)/1000,.08);last=now;if(keys.size)movement();
   if(!G.manual){accumulator+=elapsed*G.sim.options.speed;
     let steps=0;while(accumulator>=G.STEP&&steps<20){G.sim.step(G.STEP);accumulator-=G.STEP;steps++;}
     if(steps>=20)accumulator=0;
   }else accumulator=0;
   G.renderer.draw(G.sim);frames++;
   if(now-measure>800){$('fps').textContent=`${Math.round(frames*1000/(now-measure))} FPS`;measure=now;frames=0;}
   if(now-uiTime>100){updateUI();uiTime=now;}
   requestAnimationFrame(frame);
 }
 G.deploy=deploy;G.updateUI=updateUI;G.normalizeConfig=normalize;
 G.ui={store,clearInput,setTab,renderLoadout,renderEnemyRows,updateUI};
 requestAnimationFrame(frame);
})();
