from pathlib import Path
from PIL import Image
import re, xml.etree.ElementTree as ET
R=Path(__file__).resolve().parents[1]
checks=0
for p in [R/'project.godot',R/'main.tscn',*R.glob('scripts/*.gd'),*R.glob('tests/*.gd')]:
 s=p.read_text()
 for ref in re.findall(r'res://([^"\s]+)',s):
  if '%' in ref: continue
  assert (R/ref).is_file(),(p,ref)
  checks+=1
 assert not any(t in s for t in ['Camera3D','Node3D','Vector3','REFLECTED_SOURCE_DISABLED']),p
 checks+=1
for prefix in ['warden','hollow']:
 for part in ['torso','head','upperarm','forearm','thigh','shin','boot','cloak']:
  path=R/'assets'/f'{prefix}_{part}.png'
  im=Image.open(path); svg=ET.parse(R/'art_source'/f'{prefix}_{part}.svg').getroot(); assert im.size==(2*int(svg.attrib['width']),2*int(svg.attrib['height'])); im.verify(); ET.parse(R/'art_source'/f'{prefix}_{part}.svg');checks+=1
for part in ['sword','cathedral']:
 Image.open(R/'assets'/f'{part}.png').verify();ET.parse(R/'art_source'/f'{part}.svg');checks+=1
with Image.open(R/'assets'/'cathedral.png') as im: assert im.size==(3200,860)
checks+=1
with Image.open(R/'ART_PREVIEW.jpg') as im: im.verify()
checks+=1
s=(R/'scripts/lab.gd').read_text()
for key in ['range(1,6)','MOUSE_BUTTON_WHEEL_UP','MOUSE_BUTTON_WHEEL_DOWN','MOUSE_BUTTON_MIDDLE','KEY_HOME','save_report','begin_dodge','receive_hit','in_range','Camera2D','paused_lab = true']:
 assert key in s,key
 checks+=1
for key in ['KEY_W','KEY_UP','Input.get_axis("move_left","move_right")','func begin_jump','func gravity_step','func dodge_progress','func dodge_step','"dodge_distance":170.0','"jump_height":130.0','slider(content,"dodge_distance"','slider(content,"jump_height"','var toward: Vector2 = Vector2.RIGHT','a.position.x -= push','a.position.y = GROUND_Y']:
 assert key in s,key
 checks+=1
for forbidden in ['"move_up"','"move_down"','delta.y*2.0','W/S Depth','position.y,427.0,500.0']:
 assert forbidden not in s,forbidden
 checks+=1
assert 'tex.get_size()*0.5' in (R/'scripts/actor.gd').read_text();checks+=1
print(f'PASS: {checks} static package/reference/asset checks. No engine execution or GDScript parser check.')
