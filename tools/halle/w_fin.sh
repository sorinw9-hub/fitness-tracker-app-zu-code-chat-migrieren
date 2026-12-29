#!/bin/bash
# Endrender der Waage: jede Lage einzeln über heavy.sh, damit andere dazwischenkommen
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; mkdir -p wfin
for j in "$@"; do IFS=: read t teil g w spp <<< "$j"
 [ -s wfin/fin_${t}_${teil}_$g.exr ] && continue
 $H/heavy.sh waage.py t=$t teil=$teil groups=$g w=$w spp=$spp n=fin o=wfin 2>&1 | grep -E "^==|Error"
done; echo "w_fin fertig"
