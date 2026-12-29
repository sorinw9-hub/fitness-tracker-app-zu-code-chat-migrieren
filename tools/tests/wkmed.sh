#!/bin/bash
# wkmed.sh PORT BILDSCHIRM   Safari-Motor: Medaillenkasten und Medaille in der Hand, iPad dunkel und Handy hell nebeneinander
. "$(dirname "$0")/pfade.sh"; O=$S/wkm; mkdir -p $O; cd $A; python3 -I $T/zwei.py $S/zwei.json > /dev/null
hin() { echo "js:__stage.hold(true);const r=document.querySelector('$1').getBoundingClientRect();scrollTo({top:scrollY+r.top-${2:-20},behavior:'instant'});return Math.round(scrollY)"; }
lauf() { local n=$1 p=$2 d=$3; shift 3; WKP=$p WKD=:$d timeout 115 python3 tools/webkit/wk.py $O "$@" "js:return JSON.stringify(__err||[])" > $O/$n.log 2>&1; }
A="js:const m=document.querySelector('.me-m'),z=document.querySelector('.me-z b'),l=document.querySelector('.me-li');return [getComputedStyle(document.querySelector('.me-a')).backgroundImage.slice(-26),getComputedStyle(m).width,getComputedStyle(z).fontSize,getComputedStyle(l).webkitMaskImage.slice(0,22),document.querySelector('.me-a').className,innerWidth]"
K="js:document.querySelector('.me-b[data-v=\"$(date +%Y-%m)\"]').click();return 1"
Z="js:const o=__medaille._t&&__medaille._t();return JSON.stringify(o||null)"
P1=$1; D1=$2
lauf medD $P1 $D1 1180x820 dunkel go:#ausdauer warte:13000 "$(hin '#card-mon' 60)" warte:7000 "$A" bild:medD-kasten "$K" warte:9000 "$Z" bild:medD-hand "js:__medaille.um();return 1" warte:6000 "$Z" bild:medD-vorn &
DATEN=$S/zwei.json lauf medH $((P1+2)) $((D1+1)) 390x844 hell go:#ausdauer warte:13000 "$(hin '#card-mon' 60)" warte:7000 "$A" bild:medH-kasten "$K" warte:9000 "$Z" bild:medH-hand &
wait; tail -n 8 $O/medD.log $O/medH.log | cut -c1-400
