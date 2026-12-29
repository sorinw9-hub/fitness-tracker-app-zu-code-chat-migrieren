#!/bin/bash
# baum_fin.sh   Endbilder des Scheibenbaums nach baumF/, überspringt fertige; zwei gleichzeitig; wartet auf das Rack
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-12}; mkdir -p baumF
until grep -q "FERTIG rack" out/rackF.log; do sleep 5; done
for b in bb bh; do for g in sky sun lampe sunA sunM mond; do echo $b:$g; done; done | xargs -P 2 -I{} bash -c 'IFS=: read b g <<< "{}"; f=baumF/baum-$b-$g.exr; [ -s $f ] && exit; w=1800; [ $b = bh ] && w=960; $H/wr.sh rack.py teil=baum bau=$b g=$g w=$w spp=${SPP:-44} th=.008 o=baumF 2>&1 | grep "==\|rror" | tail -1'
for b in bb bh; do for g in sky sun lampe sunA sunM mond; do echo $b:$g; done; done | xargs -P 2 -I{} bash -c 'IFS=: read b g <<< "{}"; f=baumF/baum0-$b-$g.exr; [ -s $f ] && exit; w=900; [ $b = bh ] && w=480; $H/wr.sh rack.py teil=baum0 bau=$b g=$g w=$w spp=32 th=.01 o=baumF 2>&1 | grep "==\|rror" | tail -1'
echo FERTIG baum
