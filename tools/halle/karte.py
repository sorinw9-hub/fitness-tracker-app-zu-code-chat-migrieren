# Kupferstich der Wandkarte. Aufruf: karte.py [final=1300] [ansicht=vh]  -> karte/stich-v.png, stich-h.png (Tinte), marken.npz, probe.png
import numpy as np, cv2, sys, time
from scipy.interpolate import LinearNDInterpolator, PchipInterpolator
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gauss, zoom
import karte_muskeln as MU
a = dict(x.split('=') for x in sys.argv[1:]); FIN = int(a.get('final', 1300)); OUT = '/home/user/render/karte/'; G = np.load(OUT + 'geo.npz'); HO, BR, UN = float(G['hoch']), float(G['breit']), float(G['unten'])
rng = np.random.default_rng(7); SS = 3; PITCH = float(a.get('pitch', .0056))
def kurve(P):
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; d /= d[-1]; f = PchipInterpolator(d, P)
    def g(s):
        s = np.asarray(s, float); c = np.clip(s, 0, 1); q = f(c); t0 = (f(.02) - f(0)) / .02; t1 = (f(1) - f(.98)) / .02; return q + np.where(s < 0, s, 0)[..., None] * t0 + np.where(s > 1, s - 1, 0)[..., None] * t1
    return g
def rausch(h, w, z, n=1):
    q = rng.standard_normal((max(2, h // z + 3), max(2, w // z + 3))).astype('float32'); return cv2.resize(q, (w + 2 * z, h + 2 * z), interpolation=cv2.INTER_CUBIC)[:h, :w]
def groesser(q, n):
    c, L, st, _ = cv2.connectedComponentsWithStats(q); o = np.zeros_like(q)
    for i in range(1, c):
        if st[i, cv2.CC_STAT_AREA] >= n: o[L == i] = 1
    return o
glatt = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ansicht(v):
    M = MU.V if v == 'v' else MU.H; al = G['nor_' + v][..., 3] > .5; h, w = al.shape; k = h / HO; f = 1 if v == 'v' else -1
    _, ix = edt(~al, return_indices=True); hol = lambda q: q[ix[0], ix[1]]
    n = hol(G['nor_' + v][..., :3]); P = hol(G['pos_' + v][..., :3]); ao = hol(G['ao_' + v][..., 0]); ao = gauss(ao, 1.6)
    nx, ny, nz = n[..., 0] * f, n[..., 2], -n[..., 1] * f; nx, ny, nz = gauss(nx, 1.2), gauss(ny, 1.2), gauss(nz, 1.2)
    X = (np.arange(w) + .5 - w / 2) / k; Y = (h - np.arange(h) - .5) / k + UN
    lab = np.zeros((h, w), np.int16); S = np.zeros((h, w), np.float32); T = S.copy(); hx = S.copy(); hy = S.copy(); Wd = S.copy(); Ln = S.copy(); inf = []
    hoehe = np.zeros((h, w), np.float32)
    for m, (name, grp, A, B, o) in enumerate(M):
        for sd in (1, -1):
            ka, kb = kurve([(x * sd, y) for x, y in A]), kurve([(x * sd, y) for x, y in B]); ss = np.linspace(-.06, 1.06, 49); tt = np.linspace(-.12, 1.12, 21); pa, pb = ka(ss), kb(ss)
            q = pa[:, None] * (1 - tt[None, :, None]) + pb[:, None] * tt[None, :, None]; x0, x1 = q[..., 0].min(), q[..., 0].max(); y0, y1 = q[..., 1].min(), q[..., 1].max()
            i0, i1 = max(0, int((x0 * k) + w / 2) - 2), min(w, int(x1 * k + w / 2) + 3); j0, j1 = max(0, int(h - (y1 - UN) * k) - 2), min(h, int(h - (y0 - UN) * k) + 3)
            gx, gy = np.meshgrid(X[i0:i1], Y[j0:j1]); L = LinearNDInterpolator(q.reshape(-1, 2), np.stack(np.broadcast_arrays(ss[:, None], tt[None]), -1).reshape(-1, 2)); r = L(gx, gy); s, t = r[..., 0], r[..., 1]
            e = o.get('e', 4.5); br = np.hypot(*(pb - pa).T); bw = np.interp(np.nan_to_num(s), ss, br); ln = np.hypot(*np.diff((ka(np.linspace(0, 1, 30)) + kb(np.linspace(0, 1, 30))) / 2, axis=0).T).sum()
            inn = np.isfinite(s) & ((np.abs(2 * t - 1) ** e + np.abs(2 * s - 1) ** (e * 1.6)) < 1); z = lab[j0:j1, i0:i1]; inn &= (z == 0) & al[j0:j1, i0:i1]
            if inn.sum() < 40: continue
            nr = len(inf) + 1; z[inn] = nr; S[j0:j1, i0:i1][inn] = s[inn]; T[j0:j1, i0:i1][inn] = t[inn]; Wd[j0:j1, i0:i1][inn] = bw[inn]; Ln[j0:j1, i0:i1][inn] = ln
            H_ = np.where(inn, .30 * bw * np.sqrt(np.clip(1 - np.abs(2 * t - 1) ** 2.2, 0, 1)) * np.clip(np.sin(np.pi * np.clip(s, 0, 1)), 0, 1) ** .4, 0); hoehe[j0:j1, i0:i1] = np.maximum(hoehe[j0:j1, i0:i1], H_); inf.append((name, grp, sd, max(1, round(br[4:-4].max() / PITCH)), (i0, i1, j0, j1)))
    hs = gauss(hoehe, 2.2); gy_, gx_ = np.gradient(hs, 1 / k); mx, my, mz = nx - gx_ * .95, ny + gy_ * .95, nz; q = np.sqrt(mx ** 2 + my ** 2 + mz ** 2) + 1e-6; mx, my, mz = mx / q, my / q, mz / q
    Lv = np.array([-.52, .52, .68]); Lv /= np.linalg.norm(Lv); d = np.clip(mx * Lv[0] + my * Lv[1] + mz * Lv[2], 0, 1); ton = (.16 + .92 * d) * np.clip(ao, 0, 1) ** 1.15; ton -= .26 * (1 - np.clip(nz, 0, 1)) ** 2.2; glanz = np.clip(d, 0, 1) ** 9; ton += .16 * glanz
    # Hose
    hose = al & (np.abs(X)[None] < .215) & (Y[:, None] < .988 + .55 * (X[None] ** 2) * 1.0) & (Y[:, None] > .846 + .10 * np.abs(X)[None] ** 1.0 - .012 * np.cos(np.abs(X)[None] * 34)); lab[hose] = -1
    # auf Endgröße mal SS
    W3, H3 = round(FIN * w / h) * SS, FIN * SS; up = lambda q, i=cv2.INTER_LINEAR: cv2.resize(q.astype('float32'), (W3, H3), interpolation=i); K = H3 / HO; px = 1 / K
    A3 = up(gauss(al.astype('float32'), .8), cv2.INTER_CUBIC) > .5; L3 = cv2.resize(lab, (W3, H3), interpolation=cv2.INTER_NEAREST); t3 = up(ton); ink = np.zeros((H3, W3), np.float32); wob = rausch(H3, W3, 90) * .055 + rausch(H3, W3, 24) * .02; art = 1 + rausch(H3, W3, 40) * .10
    deck = lambda x: np.clip((.93 - x) * 1.06, 0, .80)
    P3 = [up(P[..., i]) for i in range(3)]; mask = np.zeros((H3, W3), np.int16)
    def linien(p, cov, hell=1.0):
        gy, gx = np.gradient(p); g = np.hypot(gx, gy) + 1e-6; r = p + wob; r = np.abs(r - np.floor(r) - .5); c = cov * art; hw = .5 * c; return np.clip((hw - r) / g + .5, 0, 1) * (c > .035) * hell * (g < .42)
    # Haut ohne Muskel: Schnittlinien um die Form
    x3 = (np.arange(W3) + .5 - W3 / 2) * px; y3 = (H3 - np.arange(H3) - .5) * px + UN; ax = np.abs(x3)[None]; tief = P3[1] * f
    kinn = glatt(1.592 - y3[:, None], 0, .022) * glatt(y3[:, None] - 1.49, 0, .03) * glatt(.075 - ax, 0, .035) if v == 'v' else 0.; p_kopf = (P3[2] + .42 * tief * (1 - .94 * kinn)) / (PITCH * .82); arm = (ax > .24) & (y3[:, None] < 1.24); p_arm = ((ax - .24) * .62 - (y3[:, None] - 1.24) * .78 - .30 * tief) / (PITCH * .82); p_fuss = (P3[2] * .9 + .55 * tief) / (PITCH * .82)
    p = np.where(arm, p_arm, np.where(y3[:, None] < .13, p_fuss, p_kopf)); frei = A3 & (L3 == 0); q_ = cv2.resize(frei.astype('uint8'), (W3 // SS, FIN), interpolation=cv2.INTER_NEAREST); q_ = cv2.morphologyEx(q_, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); q_ = groesser(q_, 1500); breit = cv2.resize(cv2.GaussianBlur(q_.astype('float32'), (0, 0), 3.2), (W3, H3), interpolation=cv2.INTER_LINEAR); kl = np.where((y3[:, None] < .055) | (arm & (y3[:, None] < 1.02)), .62, .86); ink = np.where(frei, linien(p, deck(t3) * kl) * glatt(breit, .30, .95), 0)
    q2 = np.where(arm, (ax + y3[:, None]) * .7, x3[None] + .25 * y3[:, None]) / (PITCH * .9); ink = np.maximum(ink, np.where(frei, linien(q2, np.clip((.40 - t3) * 1.25, 0, .5)) * glatt(breit, .45, 1.), 0))
    # Hose: dunkler Stoff, doppelt schraffiert, heller Streifen
    ho = A3 & (L3 == -1); c = np.clip(.92 - t3 * .62, .34, .86); u = (x3[None] * np.sign(x3)[None]); st = np.abs(u - (.150 + (.99 - y3[:, None]) * .10)) < .0055
    fal = .10 * np.sin((x3[None] * 38 + y3[:, None] * 9) + 1.4 * np.sin(y3[:, None] * 40)); c = np.clip(c + fal * glatt(1.0 - y3[:, None], .02, .10), .2, .9); c = np.where(st, .06, c)
    ink = np.maximum(ink, np.where(ho, np.maximum(linien((x3[None] * .86 + P3[2] * .5) / (PITCH * .74), c), linien((-x3[None] * .86 + P3[2] * .5) / (PITCH * .74), np.clip(c - .28, 0, .7))), 0))
    # Muskeln
    for nr, (name, grp, sd, N, (i0, i1, j0, j1)) in enumerate(inf, 1):
        z = H3 / h; b = (max(0, int(j0 * z) - 6), min(H3, int(j1 * z) + 6), max(0, int(i0 * z) - 6), min(W3, int(i1 * z) + 6)); sl = (slice(b[0], b[1]), slice(b[2], b[3])); jj = slice(max(0, j0 - 3), min(h, j1 + 3)); ii = slice(max(0, i0 - 3), min(w, i1 + 3))
        m0 = (lab[jj, ii] == nr); _, ij = edt(~m0, return_indices=True); hol2 = lambda q: q[jj, ii][ij[0], ij[1]]
        gr = np.zeros((h, w), np.float32)
        def hoch(q):
            y = (np.arange(b[0], b[1]) + .5) / z - .5 - jj.start; x = (np.arange(b[2], b[3]) + .5) / z - .5 - ii.start; mx_, my_ = np.meshgrid(x.astype('float32'), y.astype('float32')); return cv2.remap(q.astype('float32'), mx_, my_, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        mk = hoch(gauss(m0.astype('float32'), .9)) > .5; mk &= A3[sl]; dr = edt(mk); mk2 = dr > SS * .55; t, s, bw, ln = hoch(hol2(T)), hoch(hol2(S)), hoch(hol2(Wd)), hoch(hol2(Ln)); tn = t3[sl]
        # Fasern: Linienzahl fest, wo sie zusammenlaufen fällt jede zweite weg
        sp = np.maximum(bw / N, 1e-5); lv = np.clip(np.log2(PITCH * .80 / sp), 0, 5); l0 = np.floor(lv); fr = lv - l0; r = t * N + wob[sl] * 1.3; i = np.floor(r); 
        cv = deck(tn) * art[sl]; tint = np.zeros_like(t)
        for l in range(0, 5):
            on = (l0 == l); 
            if not on.any(): continue
            for sch, wt in ((2 ** l, 1 - glatt(fr, .55, 1.)), (2 ** (l + 1), 1.)):
                c_ = np.floor(r / sch) * sch + .5 * sch; dd = np.abs(r - c_) * sp; hw = .5 * sp * 2 ** (l + np.where(sch > 2 ** l, fr * .5, 0)) * cv * (wt if sch == 2 ** l else 1.); q_ = np.clip((hw - dd) / px + .5, 0, 1) * (cv > .035); tint = np.maximum(tint, np.where(on, q_, 0))
        kr = np.clip((.44 - tn) * 1.3, 0, .52); p = (s + .05 * (2 * t - 1) ** 2) * ln / (PITCH * .95); tint = np.maximum(tint, linien_lokal(p, kr, wob[sl], art[sl])); rand = np.clip((SS * (.62 + .75 * np.clip(.75 - tn, 0, .6)) - np.abs(dr - SS * .9)) + .5, 0, 1) * mk
        auslauf = glatt(dr, SS * .6, SS * 2.2); ink[sl] = np.where(mk, np.maximum(np.where(mk2, tint * auslauf, 0), rand * .92), ink[sl]); mask[sl] = np.where(mk & (dr > SS * .5), nr, mask[sl])
    # Kanten im Gesicht, an Fingern und Zehen; Umriss
    dz = P[..., 1]; ka = np.hypot(cv2.Sobel(dz.astype('float32'), cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(dz.astype('float32'), cv2.CV_32F, 0, 1, ksize=3)) * k / 8; kn = sum(np.hypot(cv2.Sobel(q.astype('float32'), cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(q.astype('float32'), cv2.CV_32F, 0, 1, ksize=3)) for q in (nx, ny, nz)) / 8
    kopf = Y[:, None] > 1.58; kante = np.clip(glatt(kn, np.where(kopf, .105, np.where(Y[:, None] < .07, .34, .13)), np.where(kopf, .30, np.where(Y[:, None] < .07, .72, .30))) * np.where(kopf, .82, .9) + glatt(ka, np.where(Y[:, None] < .07, 5., 3.2), np.where(Y[:, None] < .07, 9., 6.)) * .9, 0, 1) * (lab == 0) * (edt(al) > 2.2); ink = np.maximum(ink, np.where(frei, glatt(up(gauss(kante, .7)), .25, .7) * .9, 0))
    di = edt(A3); dunkel = up(np.clip(nx * .6 - ny * .55, 0, 1)); ink = np.maximum(ink, np.clip(SS * (1.0 + 1.0 * dunkel) - di + .5, 0, 1) * A3); ink = np.where(A3, ink, 0)
    hr = ho & (edt(ho) < SS * 1.0); ink = np.maximum(ink, hr * .95)
    wb = y3[:, None] - (.988 + .55 * (x3[None] ** 2)); sb = y3[:, None] - (.846 + .10 * ax - .012 * np.cos(ax * 34)); bund = ho & (wb > -.024); ink = np.where(bund, np.clip(linien((x3[None] + 0 * y3[:, None]) / (PITCH * .62) + 40, np.clip(.98 - t3 * .7, .3, .85)), 0, 1), ink)
    for q_ in (wb + .024, sb - .010): ink = np.where(ho & (np.abs(q_) < px * SS * .55), .95, ink)
    ink = np.maximum(ink, hr * .95)
    sch = np.zeros((H3, W3), np.float32)
    for sx in (-1, 1): sch = np.maximum(sch, 1 - np.hypot((x3[None] - (sx * .148 + .035)) / .150, (y3[:, None] - .004) / .026))
    sch = np.clip(sch, 0, 1) * (~A3); ink = np.maximum(ink, linien((y3[:, None] + 0 * x3[None]) / (PITCH * .86), np.clip(glatt(sch, 0, .7) * .78, 0, .78)) * (sch > 0))
    f1 = cv2.resize(ink.astype('float32'), (W3 // SS, FIN), interpolation=cv2.INTER_AREA); return f1, mask, A3, inf
def linien_lokal(p, cov, wob, art):
    gy, gx = np.gradient(p); g = np.hypot(gx, gy) + 1e-6; r = p + wob; r = np.abs(r - np.floor(r) - .5); c = cov * art; return np.clip((.5 * c - r) / g + .5, 0, 1) * (c > .03) * (g < .42)
if __name__ == '__main__':
    t0 = time.time(); R = {}
    for v in a.get('ansicht', 'vh'): R[v] = ansicht(v); cv2.imwrite(OUT + f'stich-{v}.png', (255 - R[v][0] * 255).astype('uint8')); print(v, R[v][0].shape, len(R[v][3]), f'{time.time() - t0:.0f} s', 'Deckung', round(float(R[v][0].mean()), 3))
    import pickle; pickle.dump({v: dict(mask=R[v][1], al=R[v][2], inf=R[v][3], ink=R[v][0]) for v in R}, open(OUT + 'marken.pkl', 'wb'))
    F = {'Br': (34, 34, 196), 'Rue': (34, 34, 196), 'Sch': (34, 34, 196), 'Be': (34, 34, 196), 'Ar': (34, 34, 196), 'Ru': (34, 34, 196), '0': None}; B_ = []
    for v in R:
        f1, mk, A3, inf = R[v]; pa = np.full(f1.shape + (3,), (196, 222, 234), np.float32); al = cv2.resize(A3.astype('float32'), f1.shape[::-1], interpolation=cv2.INTER_AREA)[..., None]; pa = pa * (1 - al) + np.array((212, 236, 246)) * al
        for nr, x in enumerate(inf, 1):
            if F[x[1]] and a.get('rot', '1') != '0': q = cv2.resize((mk == nr).astype('float32'), f1.shape[::-1], interpolation=cv2.INTER_AREA)[..., None] * float(a.get('rot', .78)); pa = pa * (1 - q) + np.array(F[x[1]]) * q
        B_.append(pa * (1 - f1[..., None]) + np.array((22, 26, 34)) * f1[..., None])
    cv2.imwrite(OUT + 'probe.png', np.concatenate(B_, 1).astype('uint8')); print('Probe', f'{time.time() - t0:.0f} s')
