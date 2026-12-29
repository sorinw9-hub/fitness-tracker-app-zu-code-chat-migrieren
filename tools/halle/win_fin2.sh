#!/bin/bash
# wartet auf win_fin.sh und rechnet dann die Lichterkette in voller Größe
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=12
until grep -q FERTIG out/winF.log; do sleep 10; done
[ -s winF/nacht-kette.exr ] || $H/wr.sh winter_kette.py w=2304 spp=${SPP:-44} o=winF neu=0 | grep "==\|Error"
echo KETTE
