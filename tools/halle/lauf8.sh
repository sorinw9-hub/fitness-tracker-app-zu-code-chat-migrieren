#!/bin/bash
# lauf8.sh   achter Läufer (Phase .75) in allen drei Lagen, ersetzt l7
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=10
for g in tag nacht maske; do [ -s laufF/l8-$g.npy ] || $H/wr.sh laeufer.py n=l8 ph=.750 dip=9 arm=0 g=$g s=1 b=1 px=190 spp=220 thr=1 o=laufF 2>&1 | grep "==\|rror" | tail -1; done
echo FERTIG l8
