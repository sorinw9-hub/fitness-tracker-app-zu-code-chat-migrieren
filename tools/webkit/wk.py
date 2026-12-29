"""Sichttest in WebKit (Engine von Safari/iPad) über WebKitGTK MiniBrowser. Nur lokal: Server auf 127.0.0.1.
Aufruf: python3 wk.py AUSGABE BREITExHOEHE hell|dunkel schritt [schritt …]
Schritte: go:#heute  warte:ms  js:<Ausdruck>  bild:name  sel:<CSS>=klick"""
import base64, http.server, json, os, re, subprocess, sys, threading, time, urllib.request, urllib.error
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, R + '/tools'); from daten import testdaten, TMP
SEED = open(testdaten(), encoding='utf-8').read(); FONT = open(R + '/tools/archivo.woff2', 'rb').read()
PORT = int(os.environ.get('WKP', 4801)); DISP = os.environ.get('WKD', ':77')
def seite():
    h = open(R + '/index.html', encoding='utf-8').read()
    h = h.replace('/* ---- Öffentliche Schnittstelle ---- */', "/* ---- Öffentliche Schnittstelle ---- */setTimeout(()=>{window.__medaille=Muenze;window.__stage=Stage;window.__rueck=Rueck;window.__feier=Feier;window.__feiern=(k,o)=>feiern({type:typeById(k),datum:\"27.12.\",style:\"\",title:\"Neue Bestleistung\",...o})},0);", 1)
    h = re.sub(r'<link[^>]+fonts\.googleapis\.com/css2[^>]*>', '<link rel="stylesheet" href="/font.css">', h); h = re.sub(r'<link[^>]+(fonts\.googleapis\.com|fonts\.gstatic\.com)"?[^>]*>', '', h)
    seed = f"<script>window.__err=[];addEventListener('error',e=>__err.push((e.message||'Laden: '+(e.target&&(e.target.src||e.target.href)))+' '+(e.lineno||'')),true);addEventListener('unhandledrejection',e=>__err.push('Promise: '+(e.reason&&e.reason.message||e.reason)));for(const k of['warn','error']){{const o=console[k];console[k]=(...a)=>{{__err.push(k+': '+a.map(x=>x&&x.message||String(x)).join(' ').slice(0,600));o.apply(console,a)}}}}try{{if(!localStorage.getItem('trainingslog-v1'))localStorage.setItem('trainingslog-v1',{json.dumps(SEEDJS())});localStorage.setItem('trainingslog-ui',JSON.stringify({{period:'3m',theme:'{THEME}'}}))}}catch(e){{__err.push('ls '+e)}}</script>"
    return h.replace('<head>', '<head>' + seed, 1)
def SEEDJS():
    """wie look.js: Backup-Format -> lokaler Speicher"""
    j = json.loads(SEED); return json.dumps({'months': j.get('months') or {}, 'settings': j.get('settings'), 'draft': None}, ensure_ascii=False)
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        p = self.path.split('?')[0].split('#')[0]
        if p in ('/', '/index.html'): b, t = seite().encode(), 'text/html; charset=utf-8'
        elif p == '/font.css': b, t = b"@font-face{font-family:Archivo;src:url(/a.woff2) format('woff2');font-weight:100 900;font-stretch:62% 125%;font-display:swap}", 'text/css'
        elif p == '/a.woff2': b, t = FONT, 'font/woff2'
        elif re.fullmatch(r'/b/[\w-]+\.webp', p) and os.path.exists(R + p): b, t = open(R + p, 'rb').read(), 'image/webp'
        else: self.send_error(404); return
        self.send_response(200); self.send_header('Content-Type', t); self.send_header('Content-Length', str(len(b))); self.end_headers()
        try: self.wfile.write(b)
        except Exception: pass
class WK:
    def __init__(s, w, h, dark):
        env = dict(os.environ, DISPLAY=DISP, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS='1', LIBGL_ALWAYS_SOFTWARE='1', GALLIUM_DRIVER='llvmpipe', GTK_THEME='Adwaita:dark' if dark else 'Adwaita', NO_AT_BRIDGE='1', GDK_BACKEND='x11'); env.pop('HTTPS_PROXY', None); env.pop('HTTP_PROXY', None); env.pop('https_proxy', None); env.pop('http_proxy', None)
        s.P = [subprocess.Popen(['Xvfb', DISP, '-screen', '0', f'{max(w, 400)+60}x{h+160}x24', '-nolisten', 'tcp'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)]; time.sleep(.8)
        s.P.append(subprocess.Popen(['WebKitWebDriver', '-p', str(PORT)], env=env, stdout=open(TMP + '/wkd.log', 'w'), stderr=subprocess.STDOUT)); time.sleep(.6)
        s.srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT + 1), H); threading.Thread(target=s.srv.serve_forever, daemon=True).start()
        r = s.rq('POST', '/session', {'capabilities': {'alwaysMatch': {'webkitgtk:browserOptions': {'binary': '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', 'args': ['--automation', f'--geometry={w}x{h+90}']}}}}); s.id = r['sessionId']; s.cap = r['capabilities']
        s.rq('POST', f'/session/{s.id}/timeouts', {'script': 60000, 'pageLoad': 60000})
        for _ in range(3):
            v = s.js('return [innerWidth,innerHeight,outerWidth,outerHeight]'); 
            if v[0] == w and v[1] == h: break
            s.rq('POST', f'/session/{s.id}/window/rect', {'width': v[2] + w - v[0], 'height': v[3] + h - v[1]}); time.sleep(.3)
    def rq(s, m, p, d=None):
        q = urllib.request.Request(f'http://127.0.0.1:{PORT}{p}', method=m, data=json.dumps(d if d is not None else {}).encode() if m == 'POST' else None, headers={'Content-Type': 'application/json'})
        try: return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q, timeout=80).read())['value']
        except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:600])
    def js(s, c, *a): return s.rq('POST', f'/session/{s.id}/execute/sync', {'script': c, 'args': list(a)})
    def ajs(s, c): return s.rq('POST', f'/session/{s.id}/execute/async', {'script': f"const done=arguments[arguments.length-1];(async()=>{{{c}}})().then(done,e=>done('FEHLER '+(e&&e.message||e)))", 'args': []})
    def go(s, h='#heute'): s.rq('POST', f'/session/{s.id}/url', {'url': f'http://127.0.0.1:{PORT+1}/{h}'})
    def shot(s, f): open(f, 'wb').write(base64.b64decode(s.rq('GET', f'/session/{s.id}/screenshot')))
    def zu(s):
        try: s.rq('DELETE', f'/session/{s.id}')
        except Exception: pass
        for p in reversed(s.P): p.terminate()
if __name__ == '__main__':
    out, g, th = sys.argv[1:4]; w, h = map(int, g.split('x')); THEME = 'dark' if th.startswith('d') else 'light'; os.makedirs(out, exist_ok=True); b = None
    try:
        b = WK(w, h, THEME == 'dark'); print('WebKit', b.cap.get('browserVersion'), b.js('return [innerWidth,innerHeight,devicePixelRatio,navigator.userAgent]'))
        for a in sys.argv[4:]:
            k, _, v = a.partition(':'); t = time.time()
            if k == 'go': b.go(v)
            elif k == 'warte': time.sleep(int(v) / 1000)
            elif k == 'js': print('  js', json.dumps(b.ajs(v), ensure_ascii=False)[:1500])
            elif k == 'bild': b.shot(f'{out}/{v}.png')
            elif k == 'lint':  # Satzprüfung aus j-lint.js auf jeder genannten Seite
                q = open(R + '/tools/tests/j-lint.js', encoding='utf-8').read(); i = q.index('p.evaluate(async () => {') + len('p.evaluate(async () => {'); f = q[i:q.index('\n    });', i)]
                for h in v.split(','):
                    b.js(f"location.hash='{h}'"); time.sleep(1.6); z = b.ajs(f); print(f'  {h}:', 'ok' if not z else ' | '.join(z[:10])[:900])
            if time.time() - t > 6: print(f'  ({k} {time.time()-t:.1f} s)')
        print('  Fehler:', json.dumps(b.js('return window.__err'), ensure_ascii=False)[:3000])
    finally:
        if b: b.zu()
