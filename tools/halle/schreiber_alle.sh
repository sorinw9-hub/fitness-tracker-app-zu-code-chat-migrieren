#!/bin/bash
# alle Teile des Gewichtsschreibers in Endqualität
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; for t in wagen stange fenster; do for l in tag nacht; do echo "$t $l"; done; done | xargs -P 3 -L1 bash -c 'nice -n 5 venv/bin/python $H/schreiber.py teil=$0 licht=$1 s=220 2>&1 | tail -1'
