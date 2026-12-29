#!/bin/bash
# spind_fin.sh   Endbilder der Spindreihe nach spindF/, überspringt fertige; zwei gleichzeitig
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-12}; mkdir -p spindF
J=""; for b in breit hoch; do for g in sun sunA lampe sky sunM mond; do J="$J front:$b:$g:"; done; done
for g in lampe sky; do for d in kettle uhr medaille scheiben gewicht pokal; do J="$J innen:breit:$g:$d"; done; J="$J innen:breit:$g: innen:hoch:$g: rueck:breit:$g:"; done
echo $J | tr ' ' '\n' | xargs -P 2 -I{} bash -c 'IFS=: read t b g d <<< "{}"; f=spindF/$t-$b-$g${d:+-$d}.exr; [ -s $f ] && exit; case $t-$b in front-breit) w=2000;; front-hoch) w=1120;; *) w=680;; esac; case $t in front) s=${SPP:-44};; *) s=80;; esac; $H/wr.sh spind.py teil=$t bau=$b g=$g ${d:+ding=$d} w=$w spp=$s th=.008 o=spindF 2>&1 | grep "==\|rror" | tail -1'
echo FERTIG spind
