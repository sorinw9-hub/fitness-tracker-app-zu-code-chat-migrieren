# Körper aus dem gemeinfreien MakeHuman-Netz (CC0): Zielformen mischen, Haltung über die mitgelieferten Gewichte, Ergebnis als npz
import json, numpy as np, sys
B = '/home/user/render/mh/'
def lade():
    V = []; F = {}; g = None
    for z in open(B + 'base.obj', encoding='utf-8', errors='replace'):
        if z.startswith('v '): V.append([float(x) for x in z.split()[1:4]])
        elif z.startswith('g '): g = z.split()[1]
        elif z.startswith('f '): F.setdefault(g, []).append([int(p.split('/')[0]) - 1 for p in z.split()[1:]])
    return np.array(V), F
def ziel(n, N):
    D = np.zeros((N, 3))
    for z in open(B + n + '.target', encoding='utf-8', errors='replace'):
        if z.startswith('#') or not z.strip(): continue
        a = z.split(); D[int(a[0])] = [float(x) for x in a[1:4]]
    return D
def rot(ax, w):
    ax = np.array(ax, float); ax /= np.linalg.norm(ax); w = np.radians(w); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(w) * K + (1 - np.cos(w)) * K @ K
def baue(m=.8, muskel=1.0, pose=None):
    V, F = lade(); N = len(V); f = 1 - m
    for k in ('caucasian', 'african', 'asian'): V = V + (ziel(k + '-male-young', N) * m if k != 'caucasian' else ziel('caucasian-male-young', N) * m + ziel('caucasian-female-young', N) * f) / (3 if k != 'caucasian' else 3)
    V = V + (ziel('universal-male-young-maxmuscle-averageweight', N) * m + ziel('universal-female-young-maxmuscle-averageweight', N) * f) * muskel
    V = V + ziel('male-young-maxmuscle-averageweight-idealproportions', N) * m + ziel('female-young-maxmuscle-averageweight-idealproportions', N) * f
    R = json.load(open(B + 'default.mhskel')); J = {k: V[v].mean(0) for k, v in R['joints'].items()}; G = {}
    W = {k: np.array(v) for k, v in json.load(open(B + 'default_weights.mhw'))['weights'].items() if len(v)}
    pose = pose or {}
    def welt(b):
        if b in G: return G[b]
        p = R['bones'][b]['parent']; A, t = welt(p) if p else (np.eye(3), np.zeros(3))
        if b in pose:
            h = J[R['bones'][b]['head']]; Q = np.eye(3)
            for ax, w in pose[b]: Q = rot(ax, w) @ Q
            A, t = A @ Q, A @ (h - Q @ h) + t
        G[b] = (A, t); return G[b]
    X = np.zeros_like(V); S = np.zeros(N)
    for b, w in W.items():
        A, t = welt(b); i = w[:, 0].astype(int); X[i] += w[:, 1:2] * (V[i] @ A.T + t); S[i] += w[:, 1]
    o = S < 1e-4; X[o] = V[o]; X[~o] /= S[~o, None]
    dom = np.full(N, -1); best = np.zeros(N); K = sorted(W)
    for j, b in enumerate(K):
        w = W[b]; i = w[:, 0].astype(int); q = w[:, 1] > best[i]; dom[i[q]] = j; best[i[q]] = w[q, 1]
    return X, F, J, dom, K, V
def spiegeln(pose):
    P = dict(pose)
    for b, l in pose.items():
        if b.endswith('.L'): P[b[:-2] + '.R'] = [((ax[0], -ax[1], -ax[2]), w) for ax, w in l]
    return P
if __name__ == '__main__':
    P = spiegeln({'clavicle.L': [((0, 0, 1), -3)], 'shoulder01.L': [((0, 0, 1), -6)], 'upperarm01.L': [((0, 0, 1), -14)], 'lowerarm01.L': [((0, 0, 1), 6)], 'upperleg01.L': [((0, 0, 1), -1.0)]})
    X, F, J, dom, K, V0 = baue(pose=P); print(X.min(0), X.max(0), {k: len(v) for k, v in F.items() if not k.startswith('joint')}); 
    q = [f for k in ('body', 'helper-l-eye', 'helper-r-eye') for f in F[k]]; print(len(q), set(map(len, q)))
    np.savez('/home/user/render/mh/figur.npz', v=X, f=np.array([f if len(f) == 4 else f + [f[-1]] for f in q]), dom=dom, K=np.array(K), v0=V0)
