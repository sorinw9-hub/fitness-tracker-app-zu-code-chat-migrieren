#!/bin/bash
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; for b in breit hoch mittel; do for g in sky lampe mond sun sunA sunM; do f=medF/licht-$b-$g.exr; [ -f $f ] || N=2 $H/wr.sh medaille.py teil=licht bau=$b g=$g w=320 spp=40 o=medF; done; done; echo FERTIG
