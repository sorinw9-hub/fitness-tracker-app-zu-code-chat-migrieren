#!/bin/bash
# Endlauf Medaillenkasten: Medaille (vorn/hinten, tag/nacht), Reliefkarten, drei Kästen in sechs Lichtlagen. Überspringt Fertiges.
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; O=medF; mkdir -p $O out
for t in vorn hinten; do for g in tag nacht; do [ -f $O/$t-$g.exr ] || N=9 $H/wr.sh medaille.py teil=$t g=$g w=640 spp=72 o=$O; done; done
[ -f $O/relief-vorn.png ] || N=9 $H/wr.sh medaille.py teil=karte o=$O n=768
[ -f $O/relief-hinten.png ] || N=9 $H/wr.sh medaille.py teil=karteh o=$O n=512
for b in breit:2000 hoch:1120 mittel:1400; do for g in sky lampe mond sun sunA sunM; do f=$O/kasten-${b%%:*}-$g.exr; [ -f $f ] || N=9 $H/wr.sh medaille.py teil=kasten bau=${b%%:*} g=$g w=${b##*:} spp=22 o=$O; done; done
echo FERTIG
