#!/bin/bash
# stopp_fin.sh   Endbilder der grünen Bretterwand nach stoppF/, überspringt fertige; zwei gleichzeitig; wartet auf den Scheibenbaum
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-10}; mkdir -p stoppF
until grep -q "FERTIG baum" out/baumF.log; do sleep 5; done
for b in breit hoch; do for g in sky sun lampe sunA sunM mond; do echo $b:$g; done; done | xargs -P 2 -I{} bash -c 'IFS=: read b g <<< "{}"; f=stoppF/wand-$b-$g.exr; [ -s $f ] && exit; w=2000; [ $b = hoch ] && w=960; $H/wr.sh stopp.py teil=wand bau=$b g=$g w=$w spp=${SPP:-40} th=.01 o=stoppF 2>&1 | grep "==\|rror" | tail -1'
echo FERTIG stopp
