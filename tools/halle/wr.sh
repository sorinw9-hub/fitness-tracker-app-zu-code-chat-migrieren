#!/bin/bash
# wr.sh skript.py key=value …  eine Blender-Rechnung ohne Warteschlange. Skripte liegen hier, Zwischenlagen und venv in /home/user/render
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; exec nice -n ${N:-5} venv/bin/python -I -c 'import sys,runpy; sys.path.insert(0,sys.argv[1]); sys.argv=[sys.argv[1]+"/"+sys.argv[2]]+sys.argv[3:]; runpy.run_path(sys.argv[0],run_name="__main__")' $H "$@" 2>&1 | grep -v "^00:\|^Fra:\|Saved\|^$\|CUEW"
