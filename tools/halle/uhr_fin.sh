#!/bin/bash
# uhr_fin.sh   Endbilder für Hallenuhr und Kreidetafel im Eingabe-Blatt, überspringt fertige
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-12}; mkdir -p uhr kreide
u() { [ -s uhr/$1$2.exr ] || $H/wr.sh uhr.py g=$1 n=$2 o=uhr $3 | grep "==\|rror" | tail -1; }
k() { [ -s kreide/$1.exr ] || $H/wr.sh kreide.py g=$1 o=kreide w=2000 spp=${SPP:-34} | grep "==\|rror" | tail -1; }
[ -s uhr/zeiger.png ] || $H/wr.sh uhr.py g=zeiger o=uhr w=240 spp=160 | grep "==\|rror" | tail -1
for g in glasT glasN; do u $g -nah "w=800 spp=32 feld=-132,132,-132,132"; done
for g in sun lampe sky mond sunA sunM; do u $g -nah "w=800 spp=40 feld=-132,132,-132,132"; k $g; u $g -wand "w=1000 spp=32"; done
echo FERTIG uhr
