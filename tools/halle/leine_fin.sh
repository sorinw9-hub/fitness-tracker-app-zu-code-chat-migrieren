#!/bin/bash
# leine_fin.sh   Hintergrund der Startnummern: Stadion aus Augenhöhe, Sommer (S) und Winter (W); überspringt fertige
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-4}; mkdir -p leine/S2 leine/W2; B="E=0,49,3.0 yaw=80 box=-.86,.74,-.17,.45 w=1200 spp=80 th=.008 fo=6 ap=.13 neu=0 weg=26"
for z in W:winter:night:flutB,flutC,sky,halle,flutA S:stadion:day:sky,sun,sunM,sunA S:stadion:night:sky,halle,flutA,flutB,flutC W:winter:day:sky,sun,sunM,sunA; do IFS=: read o p t gs <<< "$z"; n=tag; [ $t = night ] && n=nacht
  l=""; for g in ${gs//,/ }; do [ -s leine/${o}2/$n-$g.exr ] || l="$l,$g"; done; [ -z "$l" ] && continue
  $H/wr.sh $p.py t=$t $B g=${l:1} o=leine/${o}2 2>&1 | grep --line-buffered "==\|rror"; done; echo FERTIG leine
