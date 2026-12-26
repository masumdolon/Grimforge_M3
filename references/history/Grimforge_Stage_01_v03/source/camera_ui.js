/* Camera controls never feed mouse coordinates into combat facing. */
'use strict';
(() => {
if(!window.GF.ui)return;
const G=window.GF,$=id=>document.getElementById(id),c=G.config.camera;
const fields={zoom:[.65,3,.05,'Zoom','x'],pitch:[25,85,1,'Camera tilt','degrees above floor'],yaw:[-180,180,1,'Camera rotation','degrees'],panX:[-12,12,.1,'Pan east / west','world units'],panY:[-12,12,.1,'Pan north / south','world units'],exposure:[.65,1.6,.05,'Brightness','x']};
function sync(){for(const k in fields){$('cam-'+k).value=Number(c[k].toFixed(2));$('cam-'+k+'-range').value=c[k];}$('camera-mode').value=c.mode;$('camera-quality').value=c.quality;$('camera-cutaway').checked=c.cutaway;}
function apply(values){Object.assign(c,G.normalizeCamera({...c,...values}));G.renderer.setCamera(c);G.ui.store();sync();}
for(const [key,[min,max,step,label,unit]]of Object.entries(fields)){
 const wrap=document.createElement('div');wrap.className='camera-control';wrap.innerHTML=`<div class="camera-label"><label for="cam-${key}">${label}</label><input type="number" id="cam-${key}" min="${min}" max="${max}" step="${step}"></div><input type="range" id="cam-${key}-range" min="${min}" max="${max}" step="${step}" aria-label="${label} slider"><small>${unit}</small>`;$('camera-tuning').append(wrap);
 $('cam-'+key).addEventListener('change',()=>{const v=Number($('cam-'+key).value);if(!Number.isFinite(v)){sync();return;}apply({[key]:G.clamp(v,min,max)});});$('cam-'+key+'-range').addEventListener('input',()=>apply({[key]:Number($('cam-'+key+'-range').value)}));
}
for(const key of ['mode','quality'])$('camera-'+key).addEventListener('change',()=>apply({[key]:$('camera-'+key).value}));$('camera-cutaway').addEventListener('change',()=>apply({cutaway:$('camera-cutaway').checked}));
$('camera-reset').addEventListener('click',()=>apply(G.CAMERA_DEFAULTS));$('camera-reference').addEventListener('click',()=>apply({...G.CAMERA_DEFAULTS,quality:c.quality}));$('camera-close').addEventListener('click',()=>apply({zoom:2.2,pitch:43,yaw:24,mode:'duel',panX:0,panY:0}));$('camera-overhead').addEventListener('click',()=>apply({zoom:.92,pitch:77,yaw:0,mode:'arena',panX:0,panY:0}));
$('camera-export').addEventListener('click',()=>G.downloadJSON({project:'Grimforge',schema:'grimforge-camera-v1',camera:G.normalizeCamera(c)},'Grimforge_v03_Camera.json'));
$('camera-import').addEventListener('click',()=>{$('camera-file').value='';$('camera-file').click();});$('camera-file').addEventListener('change',async()=>{const f=$('camera-file').files[0];if(!f)return;try{if(f.size>40000)throw Error('File is too large.');const obj=JSON.parse(await f.text());if(obj.project!=='Grimforge'||obj.schema!=='grimforge-camera-v1'||!obj.camera)throw Error('Choose a Grimforge camera preset.');for(const [k,[lo,hi]]of Object.entries(fields))if(typeof obj.camera[k]!=='number'||!Number.isFinite(obj.camera[k])||obj.camera[k]<lo||obj.camera[k]>hi)throw Error('Invalid camera value: '+k);apply(obj.camera);$('camera-status').textContent='View restored.';}catch(e){$('camera-status').textContent='Import rejected: '+e.message;}});
const canvas=$('stage');let drag=null;
canvas.addEventListener('wheel',e=>{e.preventDefault();apply({zoom:c.zoom*Math.exp(-e.deltaY*.001)});},{passive:false});
canvas.addEventListener('pointerdown',e=>{if(e.button!==1)return;e.preventDefault();drag={x:e.clientX,y:e.clientY,orbit:e.shiftKey};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(drag.orbit)apply({yaw:((c.yaw+dx*.4+540)%360)-180,pitch:c.pitch+dy*.3});else {const factor=18/c.zoom/canvas.clientHeight,world=G.renderer.inputVector(-dx*factor,-dy*factor/Math.sin(c.pitch*Math.PI/180));apply({panX:c.panX+world.x,panY:c.panY+world.y});}});
canvas.addEventListener('pointerup',e=>{if(e.button===1){drag=null;try{canvas.releasePointerCapture(e.pointerId);}catch(_){}}});canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault();});
G.cameraUI={apply,sync};sync();
})();
