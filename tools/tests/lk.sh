#!/bin/bash
# lk.sh ORDNER auftrag…   Sichttest mit look.js, Bilder nach $S/ORDNER, Daten aus DATEN; höchstens zwei Läufe gleichzeitig (4 Kerne)
. "$(dirname "$0")/pfade.sh"; O=$1; shift
exec 8>$S/.lk1 9>$S/.lk2
if ! flock -n 8; then if ! flock -n 9; then flock 8; fi; fi
cd $S && node $A/tools/look.js --par 3 --data "$DATEN" --font $A/tools/archivo.woff2 --out $S/$O "$@"
