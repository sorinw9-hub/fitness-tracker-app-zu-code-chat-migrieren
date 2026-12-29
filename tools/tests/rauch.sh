#!/bin/bash
# rauch.sh   Rauchtest: alle Seiten auf iPad und Handy, hell und dunkel; Bilder nach $S/rauch, meldet JS-Fehler und seitliches Überlaufen
. "$(dirname "$0")/pfade.sh"; mkdir -p $S/rauch
(timeout 100 $T/lk.sh rauch "s1~heute~1180x820~light" "s2~kraft~1180x820~dark" "s3~ausdauer~1180x820~light" "s4~koerper~1180x820~dark" 2>&1 | cut -c1-200 > $S/rauch/1.log) &
(timeout 100 $T/lk.sh rauch "s5~verlauf~390x844~light" "s6~einstellungen~1180x820~light" "s7~art-lauf~390x844~dark" "s8~heute~390x844~dark" 2>&1 | cut -c1-200 > $S/rauch/2.log) &
wait; cat $S/rauch/1.log $S/rauch/2.log
