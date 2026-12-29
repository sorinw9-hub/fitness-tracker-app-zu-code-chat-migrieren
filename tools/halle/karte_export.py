# Aus dem Stich werden: karte.webp (Tinte mit Alpha, beide Figuren) und 71-karte-d.js (Umrisse je Muskel als SVG-Pfade)
import numpy as np, cv2, pickle, json, sys, io, os
from PIL import Image
a = dict(x.split('=') for x in sys.argv[1:]); Q = int(a.get('stufen', 14)); AQ = int(a.get('aq', 100)); ZIEL = a.get('ziel', '/home/user/render/karte/aus/'); os.makedirs(ZIEL, exist_ok=True)
R = pickle.load(open('/home/user/render/karte/marken.pkl', 'rb')); H = R['v']['ink'].shape[0]; K = H / 1.92; SS = R['v']['mask'].shape[0] // H; U = -.06
MX = {'v': .505, 'h': 1.505}; BR = 2.01; Y1, Y0 = 1.825, -.042; W = round(BR * K); y0 = round(H - (Y1 - U) * K); y1 = round(H - (Y0 - U) * K); out = np.zeros((y1 - y0, W), 'float32')
for v in 'vh':
    q = R[v]['ink'][y0:y1]; w = q.shape[1]; x = round(MX[v] * K - w / 2); s0 = max(0, -x); s1 = min(w, W - x); out[:, x + s0:x + s1] = np.maximum(out[:, x + s0:x + s1], q[:, s0:s1])
al = np.round(np.clip(out * 1.03, 0, 1) * Q) / Q; im = np.zeros(out.shape + (4,), 'uint8'); im[..., :3] = (29, 22, 17); im[..., 3] = (al * 255).round(); I = Image.fromarray(im, 'RGBA'); I.save(ZIEL + 'karte.webp', quality=40, alpha_quality=AQ, method=6); print('karte.webp', I.size, os.path.getsize(ZIEL + 'karte.webp'))
# Pfade in Einheiten: 1000 = Breite
z = 1000 / W; G = {'Br': 'Brust', 'Rue': 'Rücken', 'Sch': 'Schultern', 'Be': 'Beine', 'Ar': 'Arme', 'Ru': 'Rumpf'}; P = {g: [] for g in G.values()}; koerper = []; nu = 0
def pfad(m, dx, eps):
    m = cv2.copyMakeBorder(m.astype('uint8'), 1, 1, 1, 1, cv2.BORDER_CONSTANT); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); d = ''; n = 0; fl = 0; cx = cy = 0
    for c in cs:
        A = cv2.contourArea(c)
        if A < 500: continue
        c = c[:, 0].astype('float32') - 1 + .5; k = 5; cc = np.stack([np.convolve(np.r_[c[-k:, i], c[:, i], c[:k, i]], np.ones(2 * k + 1) / (2 * k + 1), 'valid') for i in (0, 1)], 1); q = cv2.approxPolyDP(cc[:, None].astype('float32'), eps, True)[:, 0]; n += len(q); xy = np.stack([(q[:, 0] / SS + dx) * z, (q[:, 1] / SS - y0) * z], 1); r = np.round(xy, 1); r = r[np.r_[True, np.any(np.diff(r, axis=0) != 0, 1)]]
        f = lambda t: ('%.1f' % t).rstrip('0').rstrip('.').replace('-0.', '-.').lstrip('0') or '0'; g = np.round(np.diff(r, axis=0), 1); d += 'M' + f(r[0, 0]) + ' ' + f(r[0, 1]) + 'l' + ' '.join(f(a_) + ('' if f(b_).startswith('-') else ' ') + f(b_) for a_, b_ in g) + 'z'; M = cv2.moments(c[:, None]); cx += M['m10']; cy += M['m01']; fl += M['m00']
    return d, n, (((cx / fl) / SS + dx) * z, ((cy / fl) / SS - y0) * z) if fl else (0, 0)
for v in 'vh':
    m, A3, inf = R[v]['mask'], R[v]['al'], R[v]['inf']; w = R[v]['ink'].shape[1]; dx = round(MX[v] * K - w / 2); d, n, _ = pfad(A3, dx, 2.6); koerper.append(d); nu += n
    for nr, x in enumerate(inf, 1):
        if x[1] not in G: continue
        mm = cv2.dilate((m == nr).astype('uint8'), np.ones((3, 3), 'uint8')); d, n, c = pfad(mm, dx, 2.2)
        if d: P[G[x[1]]].append([d, round(c[0]), round(c[1])]); nu += n
j = '// ---------- Wandkarte: Umrisse der Muskeln und Figuren (erzeugt von tools/halle/karte_export.py, Einheit: 1000 = Bildbreite) ----------\nconst KARTE = ' + json.dumps({'w': 1000, 'h': round((y1 - y0) * z, 1), 'k': koerper, 'm': P}, ensure_ascii=False, separators=(',', ':')) + ';\n'; open(ZIEL + '71-karte-d.js', 'w', encoding='utf-8').write(j); print('71-karte-d.js', len(j.encode()), 'Punkte', nu, 'Maß', round((y1 - y0) * z, 1), {g: len(x) for g, x in P.items()})
# Holz und Papier
for l in ('tag', 'nacht'):
    s = Image.open(f'/home/user/render/karte/stab-{l}-o.png'); m = s.size[1] / 54; s = s.crop((0, round(8.6 * m), s.size[0], round(47.4 * m))); s = s.resize((2000, round(s.size[1] * 2000 / s.size[0])), Image.LANCZOS); s.save(ZIEL + f'stab-{l}.webp', quality=78, alpha_quality=80, method=6); print(f'stab-{l}', s.size, os.path.getsize(ZIEL + f'stab-{l}.webp'))
    e = Image.open(f'/home/user/render/karte/stab-{l}.png').crop((round(78 * m), round(0 * m), round(94 * m), round(20 * m))); e = e.resize((64, 80), Image.LANCZOS); e.save(ZIEL + f'oese-{l}.webp', quality=86, method=6); print(f'oese-{l}', os.path.getsize(ZIEL + f'oese-{l}.webp'))
p = Image.open('/home/user/render/karte/papier.png'); p.save(ZIEL + 'papier.webp', quality=int(a.get('pq', 62)), method=6); print('papier', p.size, os.path.getsize(ZIEL + 'papier.webp'))
