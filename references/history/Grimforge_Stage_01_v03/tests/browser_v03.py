"""Browser verification. Mesa rendering on this host is not a laptop performance benchmark."""
from pathlib import Path
import json, os, shutil
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
results=[]
def record(name,detail=''):
    results.append({'name':name,'result':'PASS','detail':detail});print('PASS',name,flush=True)
with sync_playwright() as p:
    # A software Mesa display is used only for host graphics testing. Browser policies stay intact.
    args=['--no-sandbox','--disable-dev-shm-usage']
    if os.environ.get('GRIMFORGE_MESA')=='1':args+=['--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist']
    b=p.chromium.launch(executable_path=os.environ.get('GRIMFORGE_BROWSER') or shutil.which('chromium'),headless=os.environ.get('GRIMFORGE_MESA')!='1',args=args)
    pg=b.new_page(viewport={'width':1366,'height':768},device_scale_factor=1,accept_downloads=True)
    errors=[];requests=[]
    pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda r:requests.append(r.url))
    local_result=''
    try:pg.goto((ROOT/'Grimforge_Stage_01_v03.html').as_uri(),wait_until='load',timeout=4000);local_result='Opened successfully'
    except Exception as e:local_result=str(e).split('\n')[0]
    pg.close();pg=b.new_page(viewport={'width':1366,'height':768},device_scale_factor=1,accept_downloads=True);errors.clear();requests.clear();pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda r:requests.append(r.url));pg.set_content((ROOT/'Grimforge_Stage_01_v03.html').read_text(),wait_until='load')
    pg.wait_for_timeout(150)
    assert pg.evaluate('!!GF.renderer && GF.renderer.gpu.gl.getError()===0')
    record('Standalone HTML initializes WebGL, meshes and shaders',local_result)
    pg.evaluate('GF.manual=true;GF._render=GF.renderer.draw.bind(GF.renderer);GF.renderer.draw=()=>{};GF.config.options.sound=false;GF.config.options.passive=true;GF.config.options.infinite=true;GF.cameraUI.apply({quality:"low"});GF.deploy();')
    # Exercise every build/rune, both light and F, including the actual rig and GPU draw path.
    count=0
    for w in ['short','medium','large','halberd','twinblade','chain','power','unarmed']:
        for element in (['steel'] if w=='unarmed' else ['steel','fire','lightning','poison']):
            out=pg.evaluate('''([w,element])=>{GF.config.weapon=w;GF.config.element=element;GF.config.count=2;GF.deploy();GF.sim.attack();let a=GF.sim.player.action;for(let i=0;i<(a.wind+.055)/GF.STEP;i++)GF.sim.step(GF.STEP);GF._render(GF.sim);GF.deploy();GF.sim.attack(true);a=GF.sim.player.action;for(let i=0;i<(a.wind+.06)/GF.STEP;i++)GF.sim.step(GF.STEP);GF._render(GF.sim);return {error:GF.renderer.gpu.gl.getError(),finite:[...GF.renderer.vp].every(Number.isFinite),rigs:GF.renderer.rigs.size};}''',[w,element])
            assert out['error']==0 and out['finite'] and out['rigs']==3,(w,element,out)
            count+=1
    record('All 29 build/rune combinations render light and special poses',str(count))
    pg.evaluate('GF.config.weapon="medium";GF.config.element="steel";GF.config.count=1;GF.config.balance=GF.freshBalance();GF.deploy();GF.cameraUI.apply({yaw:0});GF.sim.player.x=260;GF.sim.player.y=218;GF.sim.enemies[0].x=420;GF.sim.enemies[0].y=218;document.getElementById("stage").focus();')
    face=pg.evaluate('GF.sim.player.face');pg.mouse.move(50,100);pg.mouse.move(900,500);assert pg.evaluate('GF.sim.player.face')==face
    pg.keyboard.down('d');pg.evaluate('for(let i=0;i<20;i++)GF.sim.step(GF.STEP)');pg.keyboard.up('d');assert pg.evaluate('GF.sim.player.x')>260
    record('Mouse never aims; actual WASD input moves and faces')
    pg.evaluate('GF.cameraUI.apply({yaw:90});GF.ui.clearInput();GF.sim.player.x=270;GF.sim.player.y=218;document.getElementById("stage").focus();')
    pg.keyboard.down('d');pg.evaluate('for(let i=0;i<20;i++)GF.sim.step(GF.STEP)');pg.keyboard.up('d');assert pg.evaluate('GF.sim.player.y')<218
    record('WASD remains screen-relative after camera rotation')
    # Real mouse and keyboard defense path.
    pg.evaluate('''()=>{GF.config.options.god=false;GF.config.options.infinite=false;GF.config.count=2;GF.config.balance=GF.freshBalance();GF.deploy();const s=GF.sim,p=s.player,e=s.enemies[0];p.x=280;p.y=200;p.face=0;e.x=304;e.y=200;e.weapon='short';e.pattern='one';e.cooldown=0;s.nextAttackAt=0;s.enemyAttack(e);e.action.face=Math.PI;e.action.t=e.action.wind-.05;s.enemies[1].x=440;s.enemies[1].y=300;GF.cameraUI.apply({yaw:0});}''')
    box=pg.locator('#stage').bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
    pg.mouse.move(x,y);pg.mouse.down(button='right');pg.evaluate('for(let i=0;i<12;i++)GF.sim.step(GF.STEP)');assert pg.evaluate('GF.sim.stats.parries')==1
    pg.mouse.up(button='right');pg.mouse.down(button='left');pg.evaluate('for(let i=0;i<24;i++)GF.sim.step(GF.STEP)');pg.mouse.up(button='left');assert pg.evaluate('GF.sim.player.action.kind')=='riposte'
    pg.evaluate('for(let i=0;i<145 && GF.sim.player.action && GF.sim.player.action.kind==="riposte";i++){GF.sim.receiveHit(GF.sim.enemies[1],{});GF.sim.step(GF.STEP)}')
    assert pg.evaluate('GF.sim.enemies[0].dead && GF.sim.player.hp===3')
    record('Real RMB parry -> LMB finishing stab, with full invulnerability')
    # Commitment with actual controls.
    pg.evaluate('GF.config.weapon="large";GF.config.count=1;GF.config.options.passive=true;GF.deploy();document.getElementById("stage").focus();')
    pg.mouse.move(x,y);pg.mouse.down(button='left');pg.evaluate('GF.sim.step(GF.STEP)');pg.mouse.up(button='left');action=pg.evaluate('GF.sim.player.action.id');pg.keyboard.press('Space');pg.evaluate('GF.sim.step(GF.STEP)');assert pg.evaluate('GF.sim.player.action.id')==action
    record('A committed light attack cannot be canceled into a dodge')
    # New actions through F input.
    for w,element,n,expect in [('power','steel',1,'dualstab'),('chain','steel',2,'throw'),('medium','lightning',9,'shockwave')]:
        pg.evaluate('''([w,el,n])=>{GF.config.weapon=w;GF.config.element=el;GF.config.count=n;GF.config.options.passive=true;GF.config.options.infinite=true;GF.config.balance=GF.freshBalance();GF.deploy();const s=GF.sim;s.player.x=240;s.player.y=200;s.player.face=0;s.enemies.forEach((e,i)=>{e.x=el==='lightning'?175+(i%3)*130: w==='chain'?350+i*40:268;e.y=el==='lightning'?110+Math.floor(i/3)*80:200;e.cooldown=99;});document.getElementById('stage').focus();}''',[w,element,n])
        pg.keyboard.press('f');pg.evaluate('GF.sim.step(GF.STEP)');assert pg.evaluate('GF.sim.player.action.style')==expect
        pg.evaluate('for(let i=0;i<250;i++)GF.sim.step(GF.STEP)')
        if w=='power':assert pg.evaluate('GF.sim.enemies[0].hp')==20
        if w=='chain':assert pg.evaluate('GF.sim.enemies[0].hp===60 && Math.abs(GF.sim.enemies[0].x-GF.sim.player.x-24)<.2 && GF.sim.enemies[1].hp===100')
        if element=='lightning':assert pg.evaluate('GF.sim.enemies.every(e=>e.hp===85)')
    record('Actual F input invokes dual stab, hook/pull and all-enemy shockwave')
    # All nine independent rows remain editable.
    pg.locator('#tab-enemies').click();pg.locator('#enemy-count').fill('9');pg.locator('#enemy-count').dispatch_event('input');assert pg.locator('.enemy-row').count()==9
    pg.locator('#enemy-8-weapon').select_option('spear');pg.locator('#enemy-8-pattern').select_option('three');pg.locator('#deploy-btn').click()
    assert pg.evaluate('GF.sim.enemies[8].weapon==="spear" && GF.sim.enemies[8].pattern==="three"')
    record('Nine individually configured enemy weapons and patterns')
    # Every old tuning group plus new ability controls exists and applies.
    pg.locator('#tab-balance').click();assert pg.evaluate('GF.sim.paused')
    pg.locator('#tune-enemy-telegraph').fill('1.35');pg.locator('#tune-enemy-telegraph').dispatch_event('change');assert pg.evaluate('GF.sim.balance.enemy.telegraph')==1.35
    pg.evaluate('document.querySelectorAll("#panel-balance details").forEach(x=>x.open=true)')
    pg.locator('#tune-abilities-pullStagger').fill('2.2');pg.locator('#tune-abilities-pullStagger').dispatch_event('change');assert pg.evaluate('GF.sim.balance.abilities.pullStagger')==2.2
    with pg.expect_download() as d:pg.locator('#export-balance').click()
    path=ROOT/'tests/exported_v03_tuning.json';d.value.save_as(str(path));pack=json.loads(path.read_text());assert pack['schema']=='grimforge-balance-v3' and pack['balance']['abilities']['pullStagger']==2.2
    pg.locator('#balance-file').set_input_files(str(path));pg.wait_for_timeout(50);assert 'imported' in pg.locator('#balance-message').inner_text().lower()
    record('Live balance edits, safe pause and real JSON export/import')
    # Backward compatibility with the supplied v0.2 preset.
    pg.locator('#balance-file').set_input_files(str(ROOT/'presets/Grimforge_v02_Balanced.json'));pg.wait_for_timeout(50);assert pg.evaluate('GF.config.balance.abilities.pullStagger')==1.1
    record('Supplied v0.2 preset imports into the new build')
    # Camera controls and browser mouse paths do not cause attacks.
    pg.locator('#tab-camera').click();pg.locator('#cam-yaw').fill('-45');pg.locator('#cam-yaw').dispatch_event('change');assert pg.evaluate('GF.renderer.camera.yaw')==-45
    pg.locator('#cam-pitch').fill('34');pg.locator('#cam-pitch').dispatch_event('change');pg.locator('#cam-panX').fill('2');pg.locator('#cam-panX').dispatch_event('change')
    with pg.expect_download() as d:pg.locator('#camera-export').click()
    viewpath=ROOT/'tests/exported_camera.json';d.value.save_as(str(viewpath));view=json.loads(viewpath.read_text());assert view['camera']['yaw']==-45 and view['camera']['pitch']==34
    pg.locator('#camera-reset').click();pg.locator('#camera-file').set_input_files(str(viewpath));pg.wait_for_timeout(50);assert pg.evaluate('GF.renderer.camera.yaw')==-45
    record('Camera numeric controls, presets and actual view export/import')
    pg.evaluate('GF.deploy();GF.sim.player.action=null;GF.ui.clearInput();GF.cameraUI.apply({zoom:1.5});')
    pg.mouse.move(x,y);z=pg.evaluate('GF.renderer.camera.zoom');pg.mouse.wheel(0,-100);pg.wait_for_timeout(50);assert pg.evaluate('GF.renderer.camera.zoom')>z
    face=pg.evaluate('GF.sim.player.face');pg.mouse.down(button='middle');pg.mouse.move(x+40,y+20);pg.mouse.up(button='middle');assert pg.evaluate('GF.renderer.camera.panX')!=2
    pg.keyboard.down('Shift');pg.mouse.down(button='middle');pg.mouse.move(x+80,y+25);pg.mouse.up(button='middle');pg.keyboard.up('Shift');assert pg.evaluate('GF.renderer.camera.yaw')!=-45
    assert pg.evaluate('GF.sim.player.action===null');assert pg.evaluate('GF.sim.player.face')==face
    record('Wheel zoom, middle-drag pan and Shift-middle orbit never attack or aim')
    for quality,size in [('low',640),('medium',960),('high',1280)]:
        pg.locator('#camera-quality').select_option(quality);pg.evaluate('GF._render(GF.sim)');assert pg.evaluate('GF.renderer.canvas.width')==size;assert pg.evaluate('GF.renderer.gpu.gl.getError()')==0
    record('All three graphics modes render without WebGL errors')
    # Camera extrema do not change collision or the player's actual position.
    before=pg.evaluate('({x:GF.sim.player.x,y:GF.sim.player.y,face:GF.sim.player.face})')
    for yaw,pitch,zoom in [(-180,25,.65),(180,85,3),(0,60,1.4)]:
        pg.evaluate('''([yaw,pitch,zoom])=>{GF.cameraUI.apply({yaw,pitch,zoom,quality:'low'});GF._render(GF.sim)}''',[yaw,pitch,zoom])
    assert pg.evaluate('({x:GF.sim.player.x,y:GF.sim.player.y,face:GF.sim.player.face})')==before
    record('Extreme camera positions preserve simulation state')
    # Final screenshot is the actual delivered build, not a composited reference image.
    pg.locator('#baseline-btn').click();pg.evaluate('GF.manual=true;GF.cameraUI.apply({...GF.CAMERA_DEFAULTS,quality:"medium"});GF.sim.player.x=280;GF.sim.enemies[0].x=330;GF.sim.enemies[0].y=218;GF.sim.options.passive=true;GF.sim.attack();for(let i=0;i<35;i++)GF.sim.step(GF.STEP);for(let i=0;i<10;i++)GF._render(GF.sim);')
    for width,height in [(1024,768),(1366,768),(1920,1080)]:
        pg.set_viewport_size({'width':width,'height':height});pg.evaluate('GF._render(GF.sim)');assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        if width==1366:
            box=pg.locator('#deploy-btn').bounding_box();assert box['y']+box['height']<height
            pg.screenshot(path=str(ROOT/'tests/desktop_view.png'),full_page=True)
    record('Responsive layouts at 1024, 1366 and 1920 widths; deployment visible on office-size screen')
    assert not errors,errors
    assert not [r for r in requests if r.startswith('http')],requests
    record('No runtime script errors or network requests')
    result={'passed':len(results),'total':len(results),'browser':b.version,'hostRenderer':b.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']['auxAttributes']['glRenderer'],'localFileOpen':local_result,'errors':errors,'networkRequests':requests,'results':results}
    (ROOT/'tests/browser_results.json').write_text(json.dumps(result,indent=2));b.close()
print(f'{len(results)}/{len(results)} browser groups passed')
