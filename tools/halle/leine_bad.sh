#!/bin/bash
# leine_bad.sh   Hintergrund der Startnummern fürs Schwimmen: Hallenbad vom Beckenrand; wartet auf leine_fin.sh, überspringt fertige
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-6}; mkdir -p leine/B2; until grep -q "FERTIG leine" out/leine.log; do sleep 4; done
for z in day:sky,sun,sunA night:lampe,unter,sky; do IFS=: read t gs <<< "$z"; n=tag; [ $t = night ] && n=nacht; l=""; for g in ${gs//,/ }; do [ -s leine/B2/$n-$g.exr ] || l="$l,$g"; done; [ -z "$l" ] && continue
  $H/wr.sh becken.py t=$t E=1,-10.6,1.9 yaw=90 box=-.80,.80,-.21,.74 w=880 spp=40 fo=2.4 ap=.05 neu=0 g=${l:1} o=leine/B2 2>&1 | grep --line-buffered "==\|rror"; done; echo FERTIG bad
