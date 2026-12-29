#!/bin/bash
# ruhig.sh befehl…   hält meine Blender-Rechnungen an, führt den Befehl aus, lässt sie danach weiterlaufen
PID=$(pgrep -f "render/venv|venv/bin/python -I -c import sys,runpy"); trap '[ -n "$PID" ] && kill -CONT $PID 2>/dev/null' EXIT INT TERM
[ -n "$PID" ] && kill -STOP $PID 2>/dev/null; "$@"
