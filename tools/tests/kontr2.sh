#!/bin/bash
# kontr2.sh ORDNER KARTE  misst die Schrift einer Karte auf Ausdauer in vier Lichtstimmungen, iPad und Handy, mit zwei Jahren erfundener Daten
. "$(dirname "$0")/pfade.sh"; O=$1; D=$(date +%F); mkdir -p $S/$O; export DATEN=$S/zwei.json; python3 -I $T/zwei.py $DATEN > /dev/null
K="js=$T/j-kontrast.js+noshot+nogl+art=allg+nav=0+wart=4500+in=$2"
m() { timeout 110 $T/lk.sh $O "$1M~ausdauer~$2~light~$K+um=${D}T09:20:00" "$1T~ausdauer~$2~light~$K+um=${D}T12:20:00" "$1A~ausdauer~$2~light~$K+um=${D}T16:20:00" "$1N~ausdauer~$2~dark~$K" 2>&1 | grep -v "^ok" > $S/$O/k$1.log; }
m i 1180x820 & m h 390x844 & wait; cat $S/$O/ki.log $S/$O/kh.log
