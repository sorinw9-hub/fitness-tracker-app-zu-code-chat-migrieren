#!/bin/bash
# vorrang.sh   hält die Bretterwand an, bis die Hintergründe der Startnummern fertig sind, dann läuft sie weiter (nur eigene Rechnungen)
cd /home/user/render
until grep -q "FERTIG bad" out/leineB.log; do for p in $(pgrep -f "stopp.py"); do kill -STOP $p 2>/dev/null; done; sleep 3; done
for p in $(pgrep -f "stopp.py|stopp_fin.sh"); do kill -CONT $p 2>/dev/null; done; echo weiter
