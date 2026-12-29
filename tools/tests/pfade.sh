# pfade.sh   gemeinsame Pfade der Prüfskripte, einbinden mit: . "$(dirname "$0")/pfade.sh"
#   A = Repo, T = Prüfskripte, S = Arbeitsordner für Bilder und Protokolle (TL_TMP), DATEN = Testdaten im App-Format
T=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); A=${T%/tools/tests}
export S=${TL_TMP:-/tmp/trainingslog}; mkdir -p "$S"
export DATEN=${DATEN:-$(python3 -I "$A/tools/daten.py")}
