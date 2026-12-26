"""Construit src/data/foods.json à partir de tools/foods.txt et de la table USDA SR Legacy.
Usage : python3 -I tools/build_foods.py tools/foods.txt chemin/sr.csv src/data/foods.json"""
import csv, json, sys
src, table, out = sys.argv[1:4]
with open(table, newline='', encoding='utf-8') as f:
    rows = list(csv.DictReader(f))
key = next(k for k in rows[0] if 'fdc' in k.lower())
desc = next(k for k in rows[0] if 'desc' in k.lower())
by = {r[key].split('.')[0]: r for r in rows}
cols = rows[0].keys()
def col(*names):
    for n in names:
        for c in cols:
            if c.lower() == n.lower(): return c
    for n in names:
        for c in cols:
            if c.lower().startswith(n.lower()): return c
    raise SystemExit(f'colonne introuvable : {names}')
E_, P_, L_, G_, F_ = col('Energy'), col('Protein'), col('Total lipid (fat)', 'Fat', 'Total fat'), col('Carbohydrate, by difference', 'Carbohydrate'), col('Fiber, total dietary', 'Fiber')
print('colonnes', E_, P_, L_, G_, F_, file=sys.stderr)
def num(r, c):
    v = r.get(c, '')
    return float(v) if v not in ('', None) else 0.0
CATS = {'fecu','leg','fruit','prot','lait','gras','sucre','plat','sauce','boisson','epice'}
TAGS = {'viande','porc','poisson','mer','lait','gluten','oeuf','noix','arachide','soja','sesame'}
foods, seen, names = [], set(), []
for n, line in enumerate(open(src, encoding='utf-8'), 1):
    line = line.strip()
    if not line or line.startswith('#'): continue
    parts = [p.strip() for p in line.split('|')]
    while len(parts) < 7: parts.append('')
    fid, name, s, cat, tags, units, alias = parts[:7]
    assert fid not in seen, f'ligne {n} : doublon {fid}'
    seen.add(fid)
    assert cat in CATS, f'ligne {n} : catégorie {cat}'
    t = tags.split()
    assert set(t) <= TAGS, f'ligne {n} : étiquettes {set(t)-TAGS}'
    if s.startswith('usda:'):
        i = s[5:]
        if i not in by: raise SystemExit(f'ligne {n} : {fid} {i} absent de la table')
        r = by[i]
        fib = num(r, F_)
        vals = [num(r, E_), num(r, P_), max(0, num(r, G_) - fib), num(r, L_), fib]
        names.append((fid, r[desc]))
    else:
        vals = [float(x) for x in s[4:].split(',')]
        assert len(vals) == 5, f'ligne {n}'
    k, p, g, l, f = vals
    calc = 4*p + 4*g + 9*l + 2*f
    if k > 30 and abs(calc - k) / k > .16 and fid not in ('biere','vin'):
        print(f'écart énergie {fid:18s} affiché {k:.0f} calculé {calc:.0f}', file=sys.stderr)
    u = []
    for part in [x for x in units.split(';') if x.strip()]:
        lab, gr = part.rsplit('=', 1)
        u.append([lab.strip(), float(gr)])
    assert u, f'ligne {n} : aucune portion'
    r1 = lambda x: int(x) if float(x).is_integer() else round(x, 1)
    foods.append(dict(id=fid, n=name, v=[round(k), r1(round(p,1)), r1(round(g,1)), r1(round(l,1)), r1(round(f,1))], c=cat, **({'t':t} if t else {}), u=[[a, r1(b)] for a,b in u], **({'a':alias} if alias else {})))
with open(out, 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',',':')) for x in foods) + '\n]\n')
print(len(foods), 'aliments', file=sys.stderr)
if len(sys.argv) > 4:
    for a, b in names: print(f'{a:24s} {b[:110]}')
