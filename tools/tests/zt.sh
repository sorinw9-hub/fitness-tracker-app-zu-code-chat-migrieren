#!/bin/bash
# zt.sh : Anzeigetafel in hell/dunkel, breit; Ergebnis z3/z12.png
. "$(dirname "$0")/pfade.sh"; SEL=${SEL:-.wand.zt}; V=${V:-ausdauer}; G=${G:-1180x820}; W=${W:-3800}
timeout 100 $T/lk.sh z3 "z1~$V~$G~light~js=$T/j-schnitt.js+sel=$SEL+w=$W+nogl+noshot$X" "z2~$V~$G~dark~js=$T/j-schnitt.js+sel=$SEL+w=$W+nogl+noshot$X" 2>&1 | tail -4
python3 -c "
from PIL import Image
D='$S/z3/'
a=[Image.open(D+n+'.png').convert('RGB') for n in ('z1','z2')]; print([x.size for x in a])
if a[0].size[0]>700:
    o=Image.new('RGB',(max(x.size[0] for x in a),sum(x.size[1] for x in a)+12),(90,90,90)); y=0
    for x in a: o.paste(x,(0,y)); y+=x.size[1]+12
else:
    o=Image.new('RGB',(sum(x.size[0] for x in a)+12,max(x.size[1] for x in a)),(90,90,90)); y=0
    for x in a: o.paste(x,(y,0)); y+=x.size[0]+12
o.save(D+'z12.png')"
