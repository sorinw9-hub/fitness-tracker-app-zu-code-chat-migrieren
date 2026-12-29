#!/bin/bash
# ueb_test.sh name s t g cam ziel fov [weitere]   kleine Probe + Mischung
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; n=$1; s=$2; t=$3; g=$4; o=ueb/$n; mkdir -p $o; shift 4
$H/wr.sh ueber.py s=$s t=$t g=$g o=$o w=${W:-480} spp=${SPP:-6} feld=${FELD:--160,800,-150,270} "$@" | grep "rror\|frei"; for m in ${MO:-tag}; do $H/wr.sh ueber_mix.py $o ueb/$n-$m.png s=$s mood=$m ${MIX:-} | grep "rror"; done
