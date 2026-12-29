#!/bin/bash
# Endrender Winterstadion: neun Lichtlagen und die Tiefe, nacheinander
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=12
for j in night:sky night:halle night:flutA night:flutB night:flutC day:sky day:sunM day:sun day:sunA; do t=${j%%:*}; g=${j##*:}; f=winF/$([ $t = night ] && echo nacht || echo tag)-$g.exr; [ -s $f ] && continue
 $H/wr.sh winter.py t=$t g=$g w=2304 spp=${SPP:-44} th=.014 o=winF neu=0 | grep "==\|Error"; done
$H/wr.sh winter.py t=day geo=1 w=1152 o=winF neu=0 | grep "Error"; echo FERTIG
