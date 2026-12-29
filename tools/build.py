#!/usr/bin/env python3
"""Baut index.html aus src/ (Teile in Dateinamen-Reihenfolge, mit Markierungszeilen) oder zerlegt sie wieder.
  python3 -I tools/build.py            src/* -> index.html, danach JS-Syntaxprüfung mit node
  python3 -I tools/build.py --split    index.html -> src/* (Wiederherstellung nach dem Download der Live-Datei)
"""
import pathlib, re, subprocess, sys, tempfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'src', ROOT / 'index.html'
MARK = re.compile(r'^(?:<!--|/\*)@@ (\S+) (?:-->|\*/)$')

def mark(name): return f'<!--@@ {name} -->' if name.endswith('.html') else f'/*@@ {name} */'

def split():
    SRC.mkdir(exist_ok=True)
    name, buf, n = '00-head.html', [], 0
    def flush():
        nonlocal n
        (SRC / name).write_text('\n'.join(buf) + '\n', encoding='utf-8'); n += 1
    for line in OUT.read_text(encoding='utf-8').rstrip('\n').split('\n'):
        m = MARK.match(line)
        if m: flush(); name, buf = m.group(1), []
        else: buf.append(line)
    flush(); print(f'{n} Teile nach src/ geschrieben')

def build():
    parts = sorted(p for p in SRC.iterdir() if p.is_file())
    out = []
    for i, p in enumerate(parts):
        if i: out.append(mark(p.name))
        out.append(p.read_text(encoding='utf-8').rstrip('\n'))
    html = '\n'.join(out) + '\n'
    OUT.write_text(html, encoding='utf-8')
    js = re.findall(r'<script>\n(.*?)</script>', html, re.S)
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f: f.write('\n'.join(js))
    r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
    print(f'index.html {len(html.encode())/1024:.0f} KB aus {len(parts)} Teilen, JS-Syntax', 'ok' if r.returncode == 0 else 'FEHLER\n' + r.stderr[:1500])
    sys.exit(r.returncode)

split() if '--split' in sys.argv else build()
