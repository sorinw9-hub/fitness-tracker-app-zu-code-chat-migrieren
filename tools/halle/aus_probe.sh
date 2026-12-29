#!/bin/bash
# kleine Probelagen des Beckens und Paket
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render
T=290 $H/run.sh becken.py t=night g=lampe,unter w=560 spp=8 o=bad3 neu=1
T=290 $H/run.sh becken.py t=day w=560 spp=8 o=bad3 neu=1
T=200 $H/run.sh becken.py t=day geo=1 w=560 o=bad3
T=200 $H/run.sh aus_pack.py pool bad3 box=-.66,.90,-1.02,.84 h0=3.6 gs=5 mb=0
