#!/bin/bash
# rack_fin.sh   Endbilder des Racks nach rackF/, überspringt fertige; zwei gleichzeitig; wartet auf die Spinde
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-12}; mkdir -p rackF
until grep -q "FERTIG spind" out/spindF.log; do sleep 5; done
J="stange::tag stange::nacht scheiben::tag scheiben::nacht"; for b in breit hoch; do for g in sky sun lampe sunA sunM mond; do J="$J wand:$b:$g"; done; done
echo $J | tr ' ' '\n' | xargs -P 2 -I{} bash -c 'IFS=: read t b g <<< "{}"; f=rackF/$t${b:+-$b}-$g.exr; [ -s $f ] && exit; case $t-$b in wand-breit) w=2000;; wand-hoch) w=1120;; stange-) w=2400;; *) w=600;; esac; case $t in wand) s=${SPP:-44};; *) s=96;; esac; $H/wr.sh rack.py teil=$t ${b:+bau=$b} g=$g w=$w spp=$s th=.008 o=rackF 2>&1 | grep "==\|rror" | tail -1'
echo FERTIG rack
