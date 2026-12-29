#!/bin/bash
# wkzwei.sh PAAR   zwei Safari-Prüfungen nebeneinander (eigene Ports und Bildschirme); Bilder und Protokolle nach $S/wk
. "$(dirname "$0")/pfade.sh"; O=$S/wk; mkdir -p $O; cd $A
hin() { echo "js:__stage.hold(true);const r=document.querySelector('$1').getBoundingClientRect();scrollTo({top:scrollY+r.top-${2:-20},behavior:'instant'});return Math.round(scrollY)"; }
lauf() { local n=$1 p=$2 d=$3; shift 3; WKP=$p WKD=:$d timeout 112 python3 tools/webkit/wk.py $O "$@" "js:return JSON.stringify(__err||[])" > $O/$n.log 2>&1; }
AUS="js:const c=document.querySelector('#card-elist'),q=c.querySelector('.bib-q'),g=c.querySelector('.bib-bg');return [c.className,getComputedStyle(q).transform.slice(0,60),getComputedStyle(g).backgroundImage.slice(-40),c.querySelector('.bib-s').scrollWidth,innerWidth]"
case $1 in
aus) lauf ausD 4861 91 1180x820 dunkel go:#ausdauer warte:13000 "$(hin '#card-best')" warte:9000 bild:ausD-uhren "$(hin '#card-elist')" warte:7000 "$AUS" bild:ausD-bib & lauf ausH 4863 92 390x844 hell go:#ausdauer warte:13000 "$(hin '#card-best')" warte:9000 bild:ausH-uhren "$(hin '#card-elist')" warte:7000 "$AUS" bild:ausH-bib & wait ;;
kraft) lauf krD 4865 93 1180x820 dunkel go:#kraft warte:13000 "$(hin '#card-e1')" warte:20000 bild:krD-rack "$(hin '#card-exs')" warte:7000 bild:krD-baum & lauf heH 4867 94 1180x820 hell go:#heute warte:13000 "$(hin '.sp')" warte:7000 bild:heH-spinde "js:document.querySelector('[data-act=spind]').click();return 1" warte:2500 bild:heH-tuer & wait ;;
esac
