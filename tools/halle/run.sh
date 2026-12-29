#!/bin/bash
# run.sh skript.py key=value …  Probe-Render: höchstens zwei gleichzeitig, niedrige Priorität. T=Sekunden Zeitgrenze (ab Start des Renderns)
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; unset OMP_NUM_THREADS
exec 5>/home/user/render/.r1 6>/home/user/render/.r2
while :; do flock -n 5 && break; flock -n 6 && break; sleep 0.7; done
timeout ${T:-250} nice -n 14 venv/bin/python -I -c 'import sys,runpy; sys.path.insert(0,sys.argv[1]); sys.argv=[sys.argv[1]+"/"+sys.argv[2]]+sys.argv[3:]; runpy.run_path(sys.argv[0],run_name="__main__")' $H "$@" 2>&1 | grep -v "^00:"
