#!/bin/bash
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; unset OMP_NUM_THREADS; P="nice -n 12 venv/bin/python -I"
$P $H/pano.py t=day groups=sky,sunM,sunA w=512 spp=64 o=pano
$P $H/pano.py t=night groups=sky,sun,lampA,lampB,lampC w=512 spp=64 o=pano
$P $H/lay.py t=night v=heute groups=sky,sun,lampA,lampB,lampC w=2304 spp=26 o=fin bar=0
$P $H/lay.py t=day v=heute groups=sky,sun,sunM,sunA w=2304 spp=26 o=fin bar=0
$P $H/lay.py t=night v=kraft groups=sky,sun,lampA,lampB,lampC w=2048 spp=26 o=fin bar=0
$P $H/lay.py t=day v=kraft groups=sky,sun,sunM,sunA w=2048 spp=26 o=fin bar=0
echo FERTIG
