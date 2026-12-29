#!/bin/bash
# laeufer_fin.sh   Endbilder der hölzernen Läufer nach laufF/ (Name Phase Vorlage Arme), je Tag, Nacht und Maske; überspringt fertige; vier gleichzeitig
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=${N:-10}; mkdir -p laufF
while read -r n ph dip arm; do for g in tag nacht maske; do echo "$n $ph $dip $arm $g"; done; done <<'L' | sort -k5,5r | xargs -P 4 -L1 bash -c '[ -s laufF/$0-$4.npy ] || $H/wr.sh laeufer.py n=$0 ph=$1 dip=$2 arm=$3 g=$4 s=1 b=1 px=${PX:-190} spp=${SPP:-220} thr=1 o=laufF 2>&1 | grep "==\|rror" | tail -1'
l0 .333 24 1
l1 .000 9 0
l2 .417 10 0
l3 .833 8 0
l4 .917 9 0
l5 .250 9 0
l6 .500 10 0
l7 .085 9 0
L
echo FERTIG lauf
