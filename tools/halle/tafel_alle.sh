#!/bin/bash
# alle Teile der Anzeigetafel in Endqualität; je drei gleichzeitig
export H=$(cd "$(dirname "$0")" && pwd); cd /home/user/render; J="modul:tag:matt modul:nacht:matt taster:tag: taster:nacht: hebel:tag: hebel:nacht: lampe:tag: lampe:nacht: gehaeuse:tag:weiss gehaeuse:tag:schwarz gehaeuse:nacht:weiss gehaeuse:nacht:schwarz"
echo $J | tr ' ' '\n' | xargs -P 3 -I{} bash -c 'IFS=: read t l f <<< "{}"; nice -n 5 venv/bin/python $H/tafel_modul.py teil=$t licht=$l ${f:+farbe=$f} s=${S:-160} 2>&1 | tail -1'
