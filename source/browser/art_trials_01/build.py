"""Reproducible presentation-only trial builds from the immutable v0.3 release.
Run Python 3 from any directory. No packages, downloads or changes to the base.
"""
from pathlib import Path
import json
import hashlib

HERE = Path(__file__).resolve().parent
BASE = HERE.parents[2] / 'references/history/Grimforge_Stage_01_v03'
SOURCE = BASE / 'source'
STYLES = json.loads((HERE/'styles.json').read_text())
MARKERS = [('CSS','app.css'),('DATA','data.js'),('TUNING','tuning.js'),('SIM','simulation.js'),('GPU','gpu.js'),('GEOMETRY','geometry.js'),('ROOM','room.js'),('RIG','rig.js'),('RENDER','renderer.js'),('APP','app.js'),('TUNING_UI','tuning_ui.js'),('CAMERA_UI','camera_ui.js')]


def sub(s, old, new):
    if old not in s:
        raise ValueError('Base source contract changed: '+old[:100])
    return s.replace(old,new)


def vec(a):
    return 'vec3('+','.join(f'{v:.5f}' for v in a)+')'


def gpu(s, p):
    l = p['lighting']; ash = p['id']=='minimal'
    s = sub(s, 'vec3 key=normalize(vec3(-.55,.93,.48));', 'vec3 key=normalize('+vec(l['keyDirection'])+');')
    orig='vec3 env=vec3(.10,.13,.18)+vec3(.07,.07,.06)*max(n.y,0.0);vec3 light=env+kd*shadow*vec3(.58,.46,.32)+rim*vec3(.09,.14,.22)+lantern*vec3(.65,.28,.035);'
    bands='kd=kd>.67?1.0:(kd>.22?.48:.08);rim=rim>.50?.85:rim*.18;' if ash else ''
    s=sub(s,orig,bands+f'vec3 env={vec(l["ambient"])}+{vec(l["upFill"])}*max(n.y,0.0);vec3 light=env+kd*shadow*{vec(l["key"])}+rim*{vec(l["rim"])}+lantern*{vec(l["lantern"])};')
    s=sub(s,'vec3 base=uColor.rgb*vC*tex.rgb;', 'vec3 base=uColor.rgb*vC*'+('vec3(1.0)' if ash else 'mix(vec3(1.0),tex.rgb,.35)')+';')
    s=sub(s,'uMetal*.42*shadow','uMetal*'+('.12' if ash else '.33')+'*shadow')
    s=sub(s,'vec3(1.0,.85,.59)', 'vec3(.90,.94,1.0)' if ash else 'vec3(1.0,.89,.70)')
    s=sub(s,'gl.clearColor(.026,.032,.042,1);','gl.clearColor('+','.join(str(v) for v in l['background'])+',1);')
    return s


def rig(s,p):
    s=sub(s,'const armor=enemy?[.48,.48,.41]:[.63,.60,.50],gold=enemy?[.44,.36,.22]:[.67,.48,.23],cloth=enemy?[.15,.21,.17]:[.32,.065,.09],dark=[.14,.16,.17];','const ash=G.ART.id===\'minimal\',palette=G.ART.palette[enemy?\'enemy\':\'player\'],armor=palette.armor,gold=palette.trim,cloth=palette.cloth,dark=palette.dark,mask=palette.mask;')
    s=sub(s,"r.part(items,'sphere',[0,1.18,0],[.59,.61,.34],tint(armor),paint);", "r.part(items,ash?'ashTorso':'courtTorso',[0,1.18,0],[.61,.63,.38],tint(armor),paint);")
    s=sub(s,"r.part(items,'box',[0,1.24,.13],[.42,.37,.09],tint(armor.map(v=>v*1.09)),paint);", """if(ash){
    r.part(items,'plate',[0,1.27,.17],[.37,.34,.075],tint(armor.map(v=>v*1.12)),paint);
    for(const side of [-1,1])r.part(items,'box',[side*.095,1.34,.216],[.032,.25,.018],gold,{...paint,rot:[0,0,side*.43]});
  }else{
    r.part(items,'plate',[0,1.23,.157],[.42,.40,.13],tint(armor.map(v=>v*1.14)),paint);
    for(const side of [-1,1])r.part(items,'box',[side*.16,1.23,.185],[.04,.29,.055],gold,{...paint,rot:[0,0,side*.13]});
  }""")
    s=sub(s,"r.part(items,'sphere',[0,1.31,.19],[.13,.15,.05],gold,paint);", "r.part(items,'diamond',[0,1.30,.242],[.12,.16,.045],gold,{...paint,metal:.25});")
    s=sub(s,"r.part(items,'box',[0,.74,-.21],[.44,.80,.035],cloth,{parent:body,tex:r.tex.cloth,rot:[-.08-Math.sin(this.phase)*.05,0,0]});", """r.part(items,'mantle',[0,ash?.78:.88,-.19],[ash?.61:.44,ash?1.0:.70,.12],cloth,{parent:body,tex:r.tex.cloth,rot:[-.08-Math.sin(this.phase)*.05,0,0]});
  for(const side of [-1,1])r.part(items,'plate',[side*.135,.77,.20],[.20,.34,.06],ash?cloth:tint(armor),{parent:body,rot:[-.04,side*.12,side*.08],tex:r.tex.cloth});""")
    s=sub(s,"r.part(items,'helmet',[0,1.71,.005],[.37,.44,.37],tint(armor),paint);\n  r.part(items,'box',[0,1.66,.145],[.32,.24,.12],tint(armor),paint);\n  r.part(items,'box',[0,1.72,.209],[.275,.032,.018],[.035,.044,.042],{parent:body});\n  r.part(items,'box',[0,1.61,.211],[.025,.12,.025],gold,paint);\n  for(const x of [-.083,.083])r.part(items,'box',[x,1.62,.211],[.045,.012,.012],dark,{parent:body});\n  r.part(items,'box',[0,1.88,-.015],[.045,.065,.25],gold,paint);", """r.part(items,ash?'ashHood':'courtHelm',[0,1.71,.005],[ash?.44:.39,ash?.49:.43,ash?.42:.38],tint(ash?dark:armor),paint);
  if(ash){
    r.part(items,'plate',[0,1.69,.165],[.29,.31,.15],tint(mask),{...paint,metal:.10});
    for(const x of [-.072,.072])r.part(items,'box',[x,1.73,.246],[.090,.029,.015],dark,{parent:body,rot:[0,0,x>0?.12:-.12]});
    r.part(items,'box',[0,1.64,.246],[.027,.075,.014],dark,{parent:body});
    if(enemy)for(const side of [-1,1])r.part(items,'diamond',[side*.17,1.86,-.01],[.10,.30,.10],gold,{...paint,rot:[0,0,-side*.34]});
  }else{
    r.part(items,'plate',[0,1.65,.146],[.32,.27,.14],tint(mask),paint);
    r.part(items,'box',[0,1.72,.221],[.26,.041,.019],dark,{parent:body});
    r.part(items,'box',[0,1.62,.226],[.026,.10,.020],gold,paint);
    for(const x of [-.083,.083])r.part(items,'box',[x,1.62,.222],[.043,.012,.015],dark,{parent:body});
    r.part(items,'plate',[0,1.88,-.015],[.074,.13,.29],gold,paint);
    if(enemy)r.part(items,'diamond',[0,1.94,-.035],[.12,.19,.12],gold,paint);
  }""")
    s=sub(s,"r.part(items,'sphere',s,[.27,.22,.29],tint(armor),{parent:root,tex:r.tex.metal,metal:.6});", """r.part(items,'plate',s,[ash?.30:.33,ash?.28:.24,.32],tint(armor),{parent:root,tex:r.tex.metal,metal:.6,rot:[0,0,side*.18]});
    r.part(items,'box',V.add(s,[side*.055,.025,.11]),[.17,.07,.12],gold,{parent:root,rot:[0,0,side*.18],tex:r.tex.metal,metal:.4});""")
    s=sub(s,"r.part(items,'sphere',V.add(leg.joint,[0,0,.055]),[.19,.19,.14],armor,{parent:root,tex:r.tex.metal,metal:.5});", "r.part(items,'plate',V.add(leg.joint,[0,0,.055]),[.20,.21,.17],ash?gold:armor,{parent:root,tex:r.tex.metal,metal:.5});")
    return s


def render(s,p):
    s=sub(s,"G.CAMERA_DEFAULTS={zoom:1.85,pitch:43,yaw:18,panX:0,panY:0,mode:'duel',quality:'medium',cutaway:true,exposure:1.12};","G.CAMERA_DEFAULTS={...G.ART.camera};")
    s=sub(s,'silver=[.75,.77,.73],brass=[.61,.42,.19],leather=[.17,.11,.08]', 'silver=G.ART.palette.sword.steel,brass=G.ART.palette.sword.brass,leather=G.ART.palette.sword.leather')
    s=sub(s,"this.part(items,'blade',[0,.06,0],[width,length,width],color,metal);\n    this.part(items,'box',[0,.04,0],[width*2.45,.055,.075],brass,metal);", """this.part(items,'trialBlade',[0,.06,0],[width,length,width],color,metal);
    const ash=G.ART.id==='minimal';
    this.part(items,'box',[0,.04,0],[width*(ash?2.0:2.55),.064,.079],brass,metal);
    if(!ash){for(const side of [-1,1])this.part(items,'plate',[side*width*1.17,.025,0],[.10,.15,.084],brass,{...metal,rot:[0,0,side*.64]});}
    else this.part(items,'diamond',[0,.065,0],[.13,.17,.10],brass,metal);""")
    s=sub(s,"this.part(items,'sphere',[0,-.26,0],[.09,.09,.09],brass,metal);","this.part(items,G.ART.id==='minimal'?'diamond':'plate',[0,-.26,0],[.105,.105,.105],brass,metal);")
    s=sub(s,"c.fillText('THE LANTERN VAULT',936,28)","c.fillText(G.ART.chamber,936,28)")
    s=sub(s,"'CHAMBER 01 / ARTICULATED STUDY'","'M3 / VISUAL TRIAL 01'")
    s=sub(s,"'rgba(3,7,12,.48)'","'rgba(3,7,12,.20)'")
    return s


def css(s,p):
    ash=p['id']=='minimal'
    accent='#c8444d' if ash else '#d3a85b'; panel='#16171d' if ash else '#1a292c'; text='#e5e5e0' if ash else '#ecdec1'; bg='#101116' if ash else '#101d22'; line='#393943' if ash else '#38565a'
    return s+f"""
/* Visual trial UI only: same controls and tuning. */
:root{{--bg:{bg};--panel:{panel};--line:{line};--gold:{accent};--text:{text}}}
body{{background:{bg}}}.topbar,.inspector{{background:{panel};border-color:{line}}}.brand h1,.section-heading h2{{color:{text}}}.sigil,.baseline-launch{{border-color:{accent}!important;color:{text}!important}}.version{{color:{accent}}}.primary{{background:{accent};border-color:{accent};color:#101116}}.viewport{{border-color:{accent};background:{bg};max-width:none}}.shell{{gap:16px;padding:16px 20px}}.topbar{{height:60px}}.hint-line{{margin:8px 0}}.section-heading{{margin-bottom:9px}}.readout{{margin-top:9px;margin-bottom:9px}}.footerbar{{padding-top:6px}}.trial-note{{font-size:11px;color:{text};margin:5px 0 8px;opacity:.85}}.metric{{background:{panel}}}
@media(min-width:821px){{.viewport{{max-width:calc((100vh - 294px)*1.77778 + 10px)}}}}.viewport:fullscreen{{max-width:none}}
"""


def build(p):
    shell=(SOURCE/'shell.html').read_text()
    shell=sub(shell,'Grimforge | Stage 01 Combat Sandbox','Grimforge | '+p['label'])
    shell=sub(shell,'BUILD 0.3.0 / LANTERN VAULT','M3 ART TRIAL 01 / '+p['label'].upper())
    shell=sub(shell,'The Lantern Vault',p['chamber'].title())
    shell=sub(shell,'Developer combat sandbox','Visual comparison / unchanged combat baseline')
    shell=sub(shell,'Original modeled study inspired by your reference, not final painterly production assets.', 'Original procedural trial assets, not approved production artwork.')
    shell=sub(shell,'<p class="hint-line">','<p class="trial-note">'+p['label']+' &nbsp; / &nbsp; Same v0.3 combat, one medium-sword baseline duel. Compare presentation before tuning movement or attack timing.</p><p class="hint-line">')
    for marker,name in MARKERS:
        s=(SOURCE/name).read_text()
        if marker=='DATA': s+='\nGF.ART='+json.dumps(p,ensure_ascii=True)+';\n'
        elif marker=='GPU': s=gpu(s,p)
        elif marker=='GEOMETRY': s+='\n'+(HERE/'geometry_additions.js').read_text()
        elif marker=='ROOM': s=(HERE/'room.js').read_text()
        elif marker=='RIG': s=rig(s,p)
        elif marker=='RENDER': s=render(s,p)
        elif marker=='APP': s=sub(s,'grimforge_developer_v3','grimforge_art_trial_01_'+p['id'])
        elif marker=='CSS': s=css(s,p)
        shell=sub(shell,'/*__'+marker+'__*/',s)
    assert '/*__' not in shell
    path=HERE/p['file'];path.write_text(shell,encoding='utf-8')
    print(path.name, path.stat().st_size, hashlib.sha256(path.read_bytes()).hexdigest())


if __name__=='__main__':
    for p in STYLES.values(): build(p)
