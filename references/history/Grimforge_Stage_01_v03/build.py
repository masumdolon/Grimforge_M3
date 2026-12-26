"""Assemble the offline browser prototype. Python 3, no extra packages."""
from pathlib import Path
ROOT=Path(__file__).resolve().parent
html=(ROOT/'source/shell.html').read_text()
for marker,name in [('CSS','app.css'),('DATA','data.js'),('TUNING','tuning.js'),('SIM','simulation.js'),('GPU','gpu.js'),('GEOMETRY','geometry.js'),('ROOM','room.js'),('RIG','rig.js'),('RENDER','renderer.js'),('APP','app.js'),('TUNING_UI','tuning_ui.js'),('CAMERA_UI','camera_ui.js')]:
    html=html.replace('/*__'+marker+'__*/',(ROOT/'source'/name).read_text())
assert '/*__' not in html
out=ROOT/'Grimforge_Stage_01_v03.html'
out.write_text(html)
print(out, out.stat().st_size)
