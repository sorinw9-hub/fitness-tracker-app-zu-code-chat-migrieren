#!/bin/bash
# heavy.sh skript.py key=value …  Endrender: immer nur einer gleichzeitig, niedrige Priorität
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; exec 7>.heavy; flock 7
unset OMP_NUM_THREADS; exec nice -n 12 venv/bin/python -I -c 'import sys,runpy; sys.path.insert(0,sys.argv[1]); sys.argv=[sys.argv[1]+"/"+sys.argv[2]]+sys.argv[3:]; runpy.run_path(sys.argv[0],run_name="__main__")' $H "$@"
