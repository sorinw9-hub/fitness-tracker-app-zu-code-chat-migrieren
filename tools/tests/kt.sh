#!/bin/bash
# kt.sh ORDNER auftrag…   Kraft-Seite: Wandkarte ausschneiden
. "$(dirname "$0")/pfade.sh"; timeout 58 $T/lk.sh "$@" 2>&1 | tail -4
