#!/bin/bash
# regzwei.sh X Y   Regressionsgruppen nebeneinander, Ausgabe nach $S/reg/X.log
. "$(dirname "$0")/pfade.sh"; mkdir -p $S/reg; for g in "$@"; do $T/reg.sh $g > $S/reg/$g.log 2>&1 & done; wait; for g in "$@"; do echo "== $g"; cat $S/reg/$g.log; done
