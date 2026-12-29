#!/bin/bash
# lauf.sh: Pace-Karte in vier Fassungen, zusammengesetzt nach z5/R1.png
. "$(dirname "$0")/pfade.sh"; mkdir -p $S/z5; rm -f $S/z5/r[1-4]-*.png
(timeout 100 $T/lk.sh z5 "r1~heute~1180x820~light~js=$T/j-lauf.js+km=5+zeit=0:26:10+film=6+dt=200+noshot${X1:-}" "r2~heute~1180x820~dark~js=$T/j-lauf.js+km=5+zeit=0:26:10+noshot" 2>&1 | grep "rror\|Fehler" | cut -c1-330) & (timeout 100 $T/lk.sh z5 "r3~heute~390x844~dark~js=$T/j-lauf.js+km=3,2+zeit=0:16:10+noshot" "r4~heute~1180x820~light~js=$T/j-lauf.js+art=schwimmen+km=110+zeit=0:02:40+noshot" 2>&1 | grep "rror\|Fehler" | cut -c1-330) & wait
python3 - <<'P'
import os
from PIL import Image
D=os.environ['S']+'/z5/'; o=Image.new('RGB',(3*690,3*366),(255,0,255))
for i,n in enumerate(['r1-leer','r1-f1','r1-f3','r1-f5','r1-voll','r2-voll','r4-leer','r4-voll','r3-voll']):
    a=Image.open(D+n+'.png').convert('RGB'); o.paste(a,((i%3)*690,(i//3)*366))
o.save(D+'R1.png')
P
