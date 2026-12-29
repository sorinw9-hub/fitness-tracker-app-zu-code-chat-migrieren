#!/bin/bash
# reg.sh a|b|c|d|e   Regressionslauf in Gruppen (zwei Gruppen dürfen nebeneinander laufen, siehe regzwei.sh)
#   a Gesten, Speichern mit Rekordfeier · b nachgebaute Datenbank mit Fehlern · c Grafikkontext verloren · d leerer Zustand, Einstellungen, Import · e Rekordwand, Feier ohne Kontext
. "$(dirname "$0")/pfade.sh"; r() { timeout 100 $T/lk.sh reg "$@" 2>&1 | tail -30; }
case $1 in
 a) r "act~heute~1180x820~dark~js=$T/j-act.js+noshot" "sheet~heute~820x1180~light~js=$T/j-ablauf.js+noshot";;
 b) r "cm~heute~1180x820~light~js=$T/j-cloud.js+part=main+noshot" "ch~heute~1180x820~light~js=$T/j-cloud.js+part=hot+noshot" "cs~heute~1180x820~light~js=$T/j-cloud.js+part=slow+noshot";;
 c) r "lw~heute~1180x820~dark~js=$T/j-lost.js+part=weg+noshot" "lb~heute~1180x820~dark~js=$T/j-lost.js+part=back+noshot";;
 d) r "le~heute~1180x820~light~js=$T/j-leer.js+leer+noshot" "ia~einstellungen~1180x820~light~js=$T/j-imp.js+part=arten+noshot" "id~einstellungen~1180x820~light~js=$T/j-imp.js+part=daten+leer+noshot";;
 e) r "wa~heute~1180x820~light~js=$T/j-wand.js+noshot" "fl~heute~1180x820~dark~js=$T/j-feilost.js+part=weg+noshot";;
esac
