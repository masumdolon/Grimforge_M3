"""Optional QA and static asset export: Chromium, Playwright, numpy, trimesh, Pillow.
Run with a working WebGL browser. --mesa selects a normal software GL display.
The two HTML files need none of these host packages.
"""
from pathlib import Path
import argparse, base64, hashlib, json, shutil
from io import BytesIO
import numpy as np
import trimesh
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
R=Path(__file__).resolve().parent
STYLES=json.loads((R/'styles.json').read_text())


def capture(pg):
    return pg.evaluate('''()=>{
      const r=GF.renderer,s=GF.sim,M=GF.M4;
      const meshNames=new Map(Object.entries(r.shapes.meshes).map(([n,m])=>[m,n]));
      const pack=items=>items.map(d=>({shape:meshNames.get(d.mesh)||d.side||'mesh',matrix:Array.from(d.m),data:Array.from(d.mesh.data),color:d.color,metal:d.metal||0,emission:d.emission||0}));
      const saved=r.weapon;r.weapon=()=>{};
      const character=(e,enemy)=>{const copy={...e,x:320,y:200,face:Math.PI/2,moving:false,dead:false,action:null,stun:0,parried:0,hookedBy:null,blockHeld:false,state:'idle',flash:0};let items=[];new GF.Rig(r,copy,enemy).draw(items,copy,s,0);return items.filter(d=>d.mesh!==r.shapes.meshes.disc);};
      let player,enemy;try{player=character(s.player,false);enemy=character(s.enemies[0],true);}finally{r.weapon=saved;}
      const sword=[];r.weapon(sword,M.id(),'medium','steel',GF.WEAPONS.medium.length/24);
      const floor=r.room.groups.filter(d=>d.side==='floor'),wall=r.room.groups.filter(d=>d.side==='north');
      GF._trialSamples={player,enemy,sword,floor,wall};
      return Object.fromEntries(Object.entries(GF._trialSamples).map(([k,v])=>[k,pack(v)]));
    }''')


def glb(parts,dest):
    scene=trimesh.Scene()
    for i,d in enumerate(parts):
        a=np.asarray(d['data'],dtype=np.float32).reshape(-1,11);m=np.asarray(d['matrix'],dtype=np.float64).reshape((4,4),order='F')
        v=a[:,:3]@m[:3,:3].T+m[:3,3];n=a[:,3:6]@np.linalg.inv(m[:3,:3]);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
        c=np.clip(a[:,8:11]*np.asarray(d['color'][:3]),0,1);c=np.concatenate([c,np.ones((len(c),1))],axis=1)
        faces=np.arange(len(v)).reshape(-1,3)
        tri=v[faces];geometric=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);valid=np.linalg.norm(geometric,axis=1)>1e-10
        reverse=np.einsum('ij,ij->i',geometric,n[faces].mean(axis=1))<0
        faces[reverse]=faces[reverse][:,[0,2,1]]
        mesh=trimesh.Trimesh(vertices=v,faces=faces[valid],vertex_normals=n,vertex_colors=np.round(c*255).astype(np.uint8),process=False)
        scene.add_geometry(mesh,geom_name=f'{i:03d}_{d["shape"]}',node_name=f'{i:03d}_{d["shape"]}')
    dest.write_bytes(scene.export(file_type='glb')); loaded=trimesh.load(dest,force='scene',process=False)
    assert len(loaded.geometry)>0 and np.isfinite(loaded.bounds).all(),dest
    for mesh in loaded.geometry.values():
        assert (np.einsum('ij,ij->i',mesh.face_normals,mesh.vertex_normals[mesh.faces].mean(axis=1))>=-.05).all(),dest
    return {'file':dest.name,'parts':len(parts),'triangles':int(sum(len(x.faces) for x in loaded.geometry.values())),'bytes':dest.stat().st_size}


def asset_image(pg,name):
    data=pg.evaluate('''name=>{
      const r=GF.renderer,M=GF.M4,all=GF._trialSamples;let items=all[name],eye=[3.1,2.3,4.8],target=[0,.99,0],height=2.42;
      if(name==='sword'){eye=[.6,1.5,5];target=[0,.53,0];height=1.95;}
      if(name==='room'){items=[...all.floor,...all.wall];eye=[8,11,13];target=[0,.55,-1];height=12.7;}
      r.canvas.width=800;r.canvas.height=480;
      const vp=M.mul(M.ortho(-height*800/480/2,height*800/480/2,-height/2,height/2,.1,70),M.look(eye,target));
      r.gpu.render(items,vp,eye,{shadows:false,exposure:1});return r.canvas.toDataURL('image/png').split(',')[1];
    }''',name)
    return Image.open(BytesIO(base64.b64decode(data))).convert('RGB')


def make_sheet(pg,style,folder):
    out=Image.new('RGB',(1280,920),'#10161b' if style['id']=='stylized' else '#101116');d=ImageDraw.Draw(out)
    reg='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    title=ImageFont.truetype(bold,32);body=ImageFont.truetype(reg,16);lab=ImageFont.truetype(bold,17);accent='#cda862' if style['id']=='stylized' else '#d34c54'
    d.text((28,20),'GRIMFORGE  /  '+style['label'].upper(),fill='#eae6dd',font=title)
    d.text((30,65),'ART TRIAL 01  |  Actual procedural meshes rendered from the HTML',fill='#b3b9bb',font=body)
    for i,(name,label) in enumerate([('player','01  /  PLAYER CHARACTER'),('enemy','02  /  ENEMY CHARACTER'),('sword','03  /  MEDIUM SWORD'),('room','04  /  FLOOR + WALL KIT')]):
        x=28+(i%2)*620;y=100+(i//2)*365;im=asset_image(pg,name);im.thumbnail((596,315))
        d.rectangle((x,y,x+600,y+352),outline='#465052',width=1);d.text((x+12,y+9),label,font=lab,fill=accent);out.paste(im,(x+(600-im.width)//2,y+35))
    d.text((30,853),'05  /  LIGHTING    '+style['lighting']['shading'],font=lab,fill=accent)
    d.text((30,881),'Static GLB inspection models; runtime articulation and shader remain in HTML. Creator approval pending.',font=body,fill='#c3c8c9')
    out.save(folder/'asset_sheet.png')


def check(b,style,quick):
    f=R/style['file'];pg=b.new_page(viewport={'width':1366,'height':768},device_scale_factor=1);local_open='opened'
    try:pg.goto(f.as_uri(),wait_until='load',timeout=5000)
    except Exception as e:local_open='ERR_BLOCKED_BY_ADMINISTRATOR' if 'ERR_BLOCKED_BY_ADMINISTRATOR' in str(e) else str(e).splitlines()[0]
    pg.close();pg=b.new_page(viewport={'width':1366,'height':768},device_scale_factor=1);errors=[];requests=[]
    pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda req:requests.append(req.url))
    pg.set_content(f.read_text(),wait_until='load');assert pg.evaluate('GF.renderer && GF.renderer.gpu.gl.getError()===0'),errors
    pg.evaluate('GF.manual=true;GF._draw=GF.renderer.draw.bind(GF.renderer);GF.renderer.draw=()=>{};GF._draw(GF.sim)');pg.screenshot(path=str(R/'previews'/(f.stem+'.png')))
    pg.locator('#baseline-btn').click();assert pg.evaluate('GF.sim.status==="active" && GF.sim.enemies.length===1 && GF.sim.player.weapon==="medium" && GF.sim.player.hp===3')
    pg.evaluate('GF.sim.options.passive=true;GF.sim.options.sound=false;GF.cameraUI.apply({quality:"low",yaw:0});GF.sim.player.x=260;GF.sim.player.y=200;GF.sim.player.face=0;GF.sim.enemies[0].x=430;GF.sim.enemies[0].y=200;document.getElementById("stage").focus()')
    face=pg.evaluate('GF.sim.player.face');pg.mouse.move(100,200);pg.mouse.move(700,300);assert pg.evaluate('GF.sim.player.face')==face
    pg.keyboard.down('d');pg.evaluate('for(let i=0;i<20;i++)GF.sim.step(GF.STEP)');pg.keyboard.up('d');assert pg.evaluate('GF.sim.player.x')>260
    stage=pg.locator('#stage');box=stage.bounding_box();cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
    pg.evaluate('GF.sim.player.x=300;GF.sim.player.y=200;GF.sim.player.face=0;GF.sim.enemies[0].x=328;GF.sim.enemies[0].y=200;GF.sim.enemies[0].cooldown=999;')
    pg.mouse.click(cx,cy);pg.evaluate('for(let i=0;i<100;i++)GF.sim.step(GF.STEP);GF._draw(GF.sim)');assert pg.evaluate('GF.sim.enemies[0].hp===66'),pg.evaluate('GF.sim.enemies[0].hp')
    pg.keyboard.press('r');pg.evaluate('GF.sim.options.passive=true;GF.sim.options.sound=false;GF.sim.player.x=300;GF.sim.player.y=200;GF.sim.player.face=0;GF.sim.enemies[0].x=328;GF.sim.enemies[0].y=200;GF.sim.enemies[0].cooldown=999;');pg.keyboard.press('f');pg.evaluate('for(let i=0;i<130;i++)GF.sim.step(GF.STEP);GF._draw(GF.sim)');assert pg.evaluate('!GF.sim.player.specialReady && GF.sim.enemies[0].hp<100')
    pg.keyboard.press('r');pg.keyboard.press('Space');pg.evaluate('GF.sim.step(GF.STEP);GF._draw(GF.sim)');assert pg.evaluate('GF.sim.player.action?.kind==="dodge"')
    pg.keyboard.press('r');pg.mouse.move(cx,cy);pg.mouse.down(button='right');pg.evaluate('GF.sim.step(GF.STEP)');assert pg.evaluate('GF.sim.player.blockHeld || GF.sim.player.parryWindow>0');pg.mouse.up(button='right')
    pg.keyboard.press('p');assert pg.evaluate('GF.sim.paused');pg.keyboard.press('p');assert not pg.evaluate('GF.sim.paused')
    print('PASS controls',style['id'],flush=True)
    pg.evaluate('GF.config.options.sound=false;GF.config.options.passive=true;GF.config.options.infinite=true;GF.config.count=2;GF.cameraUI.apply({quality:"low"})')
    count=0
    for w in ['medium'] if quick else ['short','medium','large','halberd','twinblade','chain','power','unarmed']:
        for el in ['steel'] if quick or w=='unarmed' else ['steel','fire','lightning','poison']:
            out=pg.evaluate('''([w,element])=>{GF.config.weapon=w;GF.config.element=element;GF.deploy();GF.sim.attack();let a=GF.sim.player.action;for(let i=0;i<(a.wind+.055)/GF.STEP;i++)GF.sim.step(GF.STEP);GF._draw(GF.sim);GF.deploy();GF.sim.attack(true);a=GF.sim.player.action;for(let i=0;i<(a.wind+.06)/GF.STEP;i++)GF.sim.step(GF.STEP);GF._draw(GF.sim);return {error:GF.renderer.gpu.gl.getError(),finite:[...GF.renderer.vp].every(Number.isFinite),rigs:GF.renderer.rigs.size};}''',[w,el]);assert out['error']==0 and out['finite'] and out['rigs']==3,(w,el,out);count+=1
    print('PASS render combinations',count,style['id'],flush=True)
    pg.evaluate('GF.config.weapon="medium";GF.config.element="steel";GF.config.count=1;GF.config.enemies[0]={weapon:"short",pattern:"one"};GF.deploy();GF._draw(GF.sim)')
    folder=R/'assets'/style['id'];folder.mkdir(parents=True,exist_ok=True);files=[]
    for name,parts in capture(pg).items():files.append(glb(parts,folder/(name+'.glb')))
    (folder/'lighting.json').write_text(json.dumps({'style':style['label'],'lighting':style['lighting'],'camera':style['camera'],'notes':'Browser light recipe, not a Godot scene. Static GLBs use vertex colors; runtime texture and shader remain in the HTML.'},indent=2)+'\n')
    make_sheet(pg,style,folder)
    (folder/'manifest.json').write_text(json.dumps({'style':style['label'],'base':'0.3.0 Lantern Vault','models':files,'lighting':'lighting.json','preview':'asset_sheet.png','provenance':'Original procedural geometry from supplied v0.3 mesh/rig and trial source. No external art imported.','limitations':'Static posed GLBs, not final rigged production assets.'},indent=2)+'\n')
    assert not errors,errors;assert not [x for x in requests if x.startswith(('http:','https:'))],requests
    result={'style':style['id'],'result':'PASS','html_sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'local_file_open':local_open,'browser_mode':'Chromium software GL, injected standalone HTML','webgl_error':0,'controls':'baseline, mouse no aim, WASD, LMB, F, Space, RMB, P, R','light_special_render_combinations':count,'external_requests':0,'page_errors':errors,'static_glb_models':files,'creator_playtest':'pending','hardware_performance':'not measured'}
    pg.close();print('PASS assets',style['id'],flush=True);return result


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--mesa',action='store_true');parser.add_argument('--quick',action='store_true');args=parser.parse_args()
    with sync_playwright() as p:
        opts=['--no-sandbox','--disable-dev-shm-usage']
        if args.mesa:opts+=['--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist']
        b=p.chromium.launch(executable_path=shutil.which('chromium'),headless=not args.mesa,args=opts);results=[]
        for style in STYLES.values():
            results.append(check(b,style,args.quick));(R/'tests'/'art_trial_results.json').write_text(json.dumps(results,indent=2)+'\n')
        b.close()
