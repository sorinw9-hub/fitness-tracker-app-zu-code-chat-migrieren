#!/bin/bash
# ueb_fin.sh a|b   Endbilder für das Eingabe-Blatt (Lagen einzeln), überspringt fertige
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; export N=11; CA='cam=40,-118,44 ziel=4.49,3.17,4.81 fov=1.1609 feld=-160,800,-150,270'; CB='cam=13,-19,6.3 ziel=0.93,0.61,-0.04 fov=1.1734 feld=-160,800,-360,270'
r() { s=$1; t=$2; g=$3; f=uebF/$s-$t-$g.exr; [ $g = dunst ] && f=uebF/$s-dunst.exr; [ -s $f ] && return; c=$CA; [ $s = bad ] && c=$CB; $H/wr.sh ueber.py s=$s t=$t g=$g o=uebF w=${W:-1920} spp=${SPP:-44} th=.016 $c | grep "==\|rror"; }
case $1 in
 a) for g in sky sun sunA sunM dunst; do r win tag $g; done; for g in sky lampe unter; do r bad nacht $g; done; for g in sky sun sunA sunM dunst; do r stad tag $g; done;;
 b) for g in sky halle flutA flutB flutC; do r win nacht $g; done; for g in sky sun sunA; do r bad tag $g; done; for g in sky halle flutA flutB flutC; do r stad nacht $g; done;;
esac; echo FERTIG $1
