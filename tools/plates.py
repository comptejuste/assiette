"""Détoure les assiettes rondes et exporte deux tailles en WebP.
Usage : plates.py dossier_png dossier_sortie [ids...]
Le bord est trouvé en rayonnant depuis l'extérieur, puis ajusté par une ellipse (moindres carrés robustes)."""
import sys, os, glob, numpy as np
from PIL import Image
src, out, only = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(out, exist_ok=True)
def bord(a):
    h, w, _ = a.shape
    lum = a.mean(2)
    fond = np.median(np.concatenate([lum[:24,:24].ravel(), lum[:24,-24:].ravel(), lum[-24:,:24].ravel(), lum[-24:,-24:].ravel()]))
    cx, cy = w/2, h/2
    pts = []
    for t in np.linspace(0, 2*np.pi, 360, endpoint=False):
        c, s = np.cos(t), np.sin(t)
        rs = np.arange(w*0.30, w*0.70, 0.5)
        x, y = cx + rs*c, cy + rs*s
        ok = (x > 1) & (x < w-2) & (y > 1) & (y < h-2)
        x, y, r = x[ok], y[ok], rs[ok]
        x0, y0 = x.astype(int), y.astype(int); fx, fy = x-x0, y-y0
        v = lum[y0,x0]*(1-fx)*(1-fy)+lum[y0,x0+1]*fx*(1-fy)+lum[y0+1,x0]*(1-fx)*fy+lum[y0+1,x0+1]*fx*fy
        v = np.convolve(v, np.ones(5)/5, 'same')
        g = v[:-8] - v[8:]                    # clair dedans, sombre dehors
        g = g[4:-4]
        if not len(g): continue
        # premier saut franc rencontré depuis l'extérieur
        seuil = max(18, g.max()*0.45)
        i = np.where(g > seuil)[0]
        if len(i) == 0: continue
        j = i[-1]; k0 = max(0, j-14); j = k0 + np.argmax(g[k0:j+1])
        rr = r[j+8]
        pts.append((cx+rr*c, cy+rr*s))
    return np.array(pts), fond
def ellipse(p):
    m = np.ones(len(p), bool)
    for _ in range(6):
        q = p[m]; c0 = q.mean(0); s = 300.0
        X = (q-c0)/s
        A = np.c_[X[:,0]**2, X[:,0]*X[:,1], X[:,1]**2, X[:,0], X[:,1]]
        k, *_ = np.linalg.lstsq(A, np.ones(len(X)), rcond=None)
        a,b,c,d,e = k
        M = np.array([[a,b/2],[b/2,c]]); ctr = np.linalg.solve(-2*M, [d,e])
        f = 1 + ctr@M@ctr
        w, V = np.linalg.eigh(M/f)
        ax = 1/np.sqrt(w)
        Y = ((p-c0)/s - ctr)@V/ax
        res = np.abs(np.hypot(Y[:,0], Y[:,1]) - 1)
        m = res < max(0.006, np.median(res)*3)
    return ctr*s+c0, ax*s, V, m.mean(), res[m].max()
rows = []
for f in sorted(glob.glob(src+'/*.png')):
    i = os.path.basename(f)[:-4]
    if i.startswith('.') or (only and i not in only): continue
    im = Image.open(f).convert('RGB'); a = np.asarray(im).astype(float)
    p, _ = bord(a)
    c, ax, V, part, rmax = ellipse(p)
    r = float(np.sqrt(ax[0]*ax[1])); ecc = float(max(ax)/min(ax))
    hors = max(r-c[0], r-c[1], c[0]+r-im.width, c[1]+r-im.height)
    # transforme l'ellipse en cercle exact, 0,7 % en dedans du bord pour éviter le liseré gris
    k = 0.993
    B = V@np.diag(ax*k)@V.T
    N = 1340
    M = B*2/N
    coef = (M[0,0], M[0,1], c[0]-M[0,0]*N/2-M[0,1]*N/2, M[1,0], M[1,1], c[1]-M[1,0]*N/2-M[1,1]*N/2)
    big = im.transform((N,N), Image.AFFINE, coef, Image.BICUBIC, fillcolor=(240,240,242))
    big.resize((670,670), Image.LANCZOS).save(f'{out}/{i}.webp', quality=88, method=6)
    big.resize((256,256), Image.LANCZOS).save(f'{out}/{i}-s.webp', quality=84, method=6)
    rows.append((i, r, ecc, part, hors))
    print(f'{i:26s} r={r:5.1f} ell={ecc:.3f} pts={part:.0%} hors={hors:5.1f}', 'A VOIR' if ecc>1.05 or part<.7 or hors>2 else '', f"{os.path.getsize(f'{out}/{i}.webp')//1024}+{os.path.getsize(f'{out}/{i}-s.webp')//1024} Ko", flush=True)
