HIER = __file__.rsplit('/', 1)[0]; APP = HIER.rsplit('/tools/', 1)[0]  # dieser Ordner, Wurzel des Repos
import json
m=json.load(open(HIER+'/meta.json'))
o="/* erzeugt von tools/halle/meta2js.py: Maßstäbe der Lichtlagen (b/*.webp) und Kugelfunktionen der Umgebung */\nconst SCN="+json.dumps(m,separators=(',',':')).replace('},"','},\n"')+";\n"
open(APP+'/src/47-scn.js','w').write(o); print(len(o))
