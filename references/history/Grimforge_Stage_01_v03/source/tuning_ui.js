/* Balance inspector. Changes go through validated data and never replace active actions. */
'use strict';
(() => {
if(!window.GF.ui)return;
  const G=window.GF, $=id=>document.getElementById(id), ui=G.ui, config=G.config;
  let selected=config.weapon;
  const pretty=n=>String(Number(n.toFixed(3)));
  function message(text,error=false){$('balance-message').textContent=text;$('balance-message').classList.toggle('error',error);}
  function pauseForEdit(){if(G.sim.status==='active'){G.sim.setPaused(true);ui.clearInput();ui.updateUI();}}
  function applyBalance(raw,label='CUSTOM TUNING'){
    pauseForEdit();config.balance=G.normalizeBalance(raw);G.sim.setBalance(config.balance);ui.store();
    $('balance-state').textContent=label;ui.renderLoadout();renderSummary();ui.updateUI();
    document.querySelectorAll('.pressure-presets button').forEach(b=>b.setAttribute('aria-pressed','false'));
  }
  function valueOf(group,key){return group==='weapons'?config.balance.weapons[selected][key]:config.balance[group][key];}
  function setValue(group,key,value){
    const next=G.copy(config.balance),target=group==='weapons'?next.weapons[selected]:next[group];target[key]=value;
    if(group==='enemy'){
      if(key==='recoveryMin'&&value>next.enemy.recoveryMax)next.enemy.recoveryMax=value;
      if(key==='recoveryMax'&&value<next.enemy.recoveryMin)next.enemy.recoveryMin=value;
    }
    applyBalance(next);syncControls();
  }
  function controls(container,group){
    const root=$(container);root.replaceChildren();
    for(const [key,[min,max,step,label,unit]] of Object.entries(G.TUNING_FIELDS[group])){
      const wrap=document.createElement('div');wrap.className='tuning-control';
      const top=document.createElement('div');top.className='tuning-label';
      const id=`tune-${group}-${key}`,text=document.createElement('label');text.htmlFor=id;text.textContent=label;
      const num=document.createElement('input');num.type='number';num.id=id;num.min=min;num.max=max;num.step='any';num.value=pretty(valueOf(group,key));
      num.setAttribute('aria-label',label);num.dataset.group=group;num.dataset.key=key;
      const range=document.createElement('input');range.type='range';range.min=min;range.max=max;range.step=step;range.value=valueOf(group,key);
      range.id=id+'-slider';range.setAttribute('aria-label',label+' slider');range.dataset.group=group;range.dataset.key=key;
      const foot=document.createElement('div');foot.className='tuning-unit';foot.textContent=unit;foot.id=id+'-unit';
      top.append(text,num);wrap.append(top,range,foot);root.append(wrap);
      num.addEventListener('change',()=>{
        const n=Number(num.value);
        if(!num.value.trim()||!Number.isFinite(n)||n<min||n>max||(key==='maxAttackers'&&!Number.isInteger(n))){
          num.value=pretty(valueOf(group,key));message(`Use a value from ${min} to ${max}${key==='maxAttackers'?' (whole number)':''}.`,true);return;
        }
        setValue(group,key,n);message('Applied to new actions. Use Resume combat when ready.');
      });
      range.addEventListener('input',()=>{setValue(group,key,Number(range.value));message('Applied to new actions. Use Resume combat when ready.');});
    }
  }
  function syncControls(){
    document.querySelectorAll('.tuning-control input').forEach(el=>{
      const n=valueOf(el.dataset.group,el.dataset.key);el.value=el.type==='number'?pretty(n):n;
    });
    const cap=$('tune-enemy-maxAttackers-unit');
    if(cap)cap.textContent=config.balance.enemy.maxAttackers===0?'AUTO: 1 / 2 / 3 according to living enemy count':'Fixed cap; never more than the living enemy count';
  }
  function renderSummary(){
    const s=G.weaponSummary(config.balance,selected,config.options.twinContacts),w=G.weaponFor(config.balance,selected);
    const box=$('weapon-summary');box.replaceChildren();
    for(const line of [
      `${w.label} / ${s.contacts} contact${s.contacts===1?'':'s'} per light`,
      `${pretty(w.damage)} damage each / ${s.hitsToKill} contacts to defeat`,
      `${s.actionsToKill} full light actions to defeat / ${s.attacksPerBar} per stamina bar`,
      `${pretty(s.cycle)}s committed / ${pretty(w.recovery)}s recovery`,
      `${pretty(s.dps)} raw damage per second`,
      `${pretty(s.special)} physical special damage (all contacts)`
    ]){const row=document.createElement('div');row.textContent=line;box.append(row);}
    const note=document.createElement('small');note.textContent='Calculated against 100 HP. Assumes all contacts connect, no stamina recovery or elemental bonus; not measured encounter performance.';box.append(note);
  }
  function selectWeapon(id){selected=G.WEAPONS[id]?id:'medium';$('tune-weapon').value=selected;controls('weapon-tuning','weapons');renderSummary();}
  function rebuild(){controls('enemy-tuning','enemy');controls('defense-tuning','defense');controls('rune-tuning','runes');controls('ability-tuning','abilities');selectWeapon(selected);syncControls();}
  for(const [id,w] of Object.entries(G.WEAPONS)){const option=document.createElement('option');option.value=id;option.textContent=w.label;$('tune-weapon').append(option);}
  $('tune-weapon').addEventListener('change',()=>selectWeapon($('tune-weapon').value));
  for(const name of ['gentle','balanced','intense'])$('preset-'+name).addEventListener('click',()=>{
    applyBalance(G.pressurePreset(name,config.balance),name.toUpperCase()+' ENEMY PRESSURE');rebuild();$('preset-'+name).setAttribute('aria-pressed','true');
    message('Enemy pressure changed. Weapon and defense values were retained.');
  });
  $('balance-resume').addEventListener('click',()=>{ui.clearInput();G.sim.setPaused(false);$('stage').focus({preventScroll:true});ui.updateUI();});
  $('reset-weapon').addEventListener('click',()=>{
    const next=G.copy(config.balance);next.weapons[selected]=G.copy(G.BALANCE_DEFAULTS.weapons[selected]);applyBalance(next);selectWeapon(selected);message('This weapon restored to the v0.3 baseline.');
  });
  $('reset-balance').addEventListener('click',()=>{applyBalance(G.freshBalance(),'BALANCED BASELINE');rebuild();message('All tuning restored. Loadout and encounter choices are unchanged.');});
  function downloadJSON(data,name){
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('export-balance').addEventListener('click',()=>{downloadJSON(G.balancePack(config.balance),'Grimforge_v03_Tuning.json');message('Tuning exported. Use Import tuning to restore it on another machine.');});
  $('import-balance').addEventListener('click',()=>{$('balance-file').value='';$('balance-file').click();});
  $('balance-file').addEventListener('change',async()=>{
    const file=$('balance-file').files[0];if(!file)return;
    if(file.size>200000){message('Choose a tuning JSON file under 200 KB.',true);return;}
    try{
      const raw=JSON.parse(await file.text()),balance=G.importBalance(raw);
      applyBalance(balance,'IMPORTED TUNING');rebuild();message('Tuning imported. Loadout and enemy selections were not changed.');
    }catch(err){message('Import rejected: '+(err instanceof SyntaxError?'The file is not valid JSON.':err.message),true);}
  });
  $('baseline-btn').title='Resets tuning and starts one medium-sword duel. Export custom tuning first.';
  $('baseline-btn').addEventListener('click',()=>{
    const sound=config.options.sound;config.weapon='medium';config.element='steel';config.count=1;
    config.enemies=G.copy(G.DEFAULTS.enemies);config.enemies[0]={weapon:'short',pattern:'one'};
    config.options=G.copy(G.DEFAULTS.options);config.options.sound=sound;config.balance=G.freshBalance();
    for(const name of ['hitboxes','telegraphs','shake','god','infinite','passive'])$('opt-'+name).checked=config.options[name];
    $('speed').value=String(config.options.speed);$('twin-contacts').value=String(config.options.twinContacts);
    selected='medium';rebuild();ui.renderLoadout();ui.renderEnemyRows();$('balance-state').textContent='BALANCED BASELINE';
    ui.setTab('loadout');G.deploy();G.sim.say('BASELINE DUEL / Read one slash, then punish recovery.',3);message('');
  });
  // Keyboard traversal for the four inspector tabs.
  const tabs=Array.from(document.querySelectorAll('.tab'));
  tabs.forEach((tab,i)=>tab.addEventListener('keydown',e=>{
    let target=null;if(e.key==='ArrowRight')target=(i+1)%tabs.length;if(e.key==='ArrowLeft')target=(i+tabs.length-1)%tabs.length;
    if(e.key==='Home')target=0;if(e.key==='End')target=tabs.length-1;
    if(target!==null){e.preventDefault();ui.setTab(tabs[target].dataset.tab);tabs[target].focus();}
  }));
  $('twin-contacts').addEventListener('change',renderSummary);
  G.tuningUI={applyBalance,rebuild,selectWeapon,renderSummary};G.downloadJSON=downloadJSON;
  rebuild();ui.store();
})();
