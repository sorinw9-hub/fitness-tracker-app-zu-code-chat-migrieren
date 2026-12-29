"""Testdaten für die örtlichen Prüfungen (App-Format). Echte Datenexporte liegen nur im privaten Ordner neben dem Repo, nie darin.
  python3 -I tools/daten.py   gibt den Pfad aus: $DATEN, sonst der neueste Export in $TL_PRIVAT, sonst erfundene Daten (tests/zwei.py)"""
import glob, os, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRIVAT = os.environ.get('TL_PRIVAT') or os.path.join(os.path.dirname(R), 'trainingslog', 'backup')
TMP = os.environ.get('TL_TMP') or '/tmp/trainingslog'

def exporte(): return sorted(glob.glob(PRIVAT + '/trainingslog-backup-*.json'))

def testdaten():
    if os.environ.get('DATEN'): return os.environ['DATEN']
    if exporte(): return exporte()[-1]
    z = TMP + '/zwei.json'
    if not os.path.exists(z): subprocess.run([sys.executable, '-I', R + '/tools/tests/zwei.py', z], check=True, stdout=sys.stderr)
    return z

if __name__ == '__main__': print(testdaten())
