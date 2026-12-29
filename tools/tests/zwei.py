"""Zwei Jahre erfundene Trainings im App-Format bis heute, nur zum Testen. Nichts darin stammt aus echten Daten.
  python3 -I tools/tests/zwei.py [ZIEL.json]   ohne Ziel: $TL_TMP/zwei.json"""
import datetime as D, json, os, random, sys
Z = sys.argv[1] if len(sys.argv) > 1 else (os.environ.get('TL_TMP') or '/tmp/trainingslog') + '/zwei.json'
U = 1796673847379; random.seed(5); ENDE = D.date.today(); d = ENDE - D.timedelta(747); M = {}; n = 0; bank = 60.; knie = 80.; kreuz = 100.
ART = lambda id, name, kind, slot, icon, **k: dict(id=id, name=name, kind=kind, slot=slot, icon=icon, **k)
SETTINGS = {'v': 1, 'goals': {'perWeek': 4, 'kmWeek': 20, 'weight': 82}, 'types': [
    ART('kraft', 'Kraft', 'strength', 0, 'dumbbell'), ART('lauf', 'Laufen', 'distance', 1, 'run', unit='km', pace='minkm'), ART('sport', 'Ballsport', 'session', 6, 'spark'),
    ART('cindy', 'Cindy', 'score', 7, 'spark', wod={'cap': 20, 'mv': [['Klimmzüge', 5], ['Liegestütze', 10], ['Kniebeugen', 15]]}), ART('judo', 'Judo', 'session', 2, 'belt'), ART('mobility', 'Mobility', 'session', 3, 'lotus'),
    ART('rad', 'Rad', 'distance', 4, 'bike', unit='km', pace='kmh'), ART('schwimmen', 'Schwimmen', 'distance', 5, 'swim', unit='m', pace='min100'), ART('sonst', 'Sonstiges', 'session', -1, 'spark')]}

def leer(t, **k):
    r = {'d': None, 'del': False, 'ex': None, 'hm': None, 'hr': None, 'km': None, 'min': None, 'n': None, 'rd': None, 'rp': None, 'rpe': None, 'rt': None, 'sec': None, 'src': None, 't': t, 'u': U}
    r.update(k); return r
def monat(): return M.setdefault('m-' + d.isoformat()[:7], {'s': {}, 'v': 1, 'w': {}})

while d <= ENDE:
    p = {0: .72, 1: .6, 2: .55, 3: .62, 4: .6, 5: .5, 6: .2}[d.weekday()]
    if d.month == 8 and d.day < 17: p *= .25
    for k in range(2):
        if random.random() >= (p if k == 0 else .13): continue
        t = random.choices(['kraft', 'lauf', 'sport', 'judo', 'mobility', 'schwimmen', 'cindy', 'sonst'], [34, 26, 12, 8, 7, 6, 4, 3])[0]; n += 1
        if t == 'kraft':
            bank += random.random()*.35; knie += random.random()*.45; kreuz += random.random()*.5; ex = []
            for e, w in random.sample([('bank', bank), ('kniebeuge', knie), ('kreuzheben', kreuz), ('schraeg', bank*.8)], random.randint(1, 3)):
                ex.append({'e': e, 's': [[round(w*q/2.5)*2.5, r] for q, r in ((.8, 8), (.88, 5), (.94, 3))[:random.randint(1, 3)]]})
            s = leer(t, ex=ex, min=random.choice([45, 60, 75, 90]), n=random.choice([None, None, None, 'Technik', 'Gute Einheit']))
        elif t == 'lauf': km = round(random.choice([3, 4, 5, 5, 6, 8, 10, 12]) + random.random(), 2); s = leer(t, km=km, sec=int(km*random.uniform(300, 385)), hr=random.randint(142, 172), hm=random.randint(10, 120), rt=random.choice([None, 'easy', 'tempo']))
        elif t == 'schwimmen': km = random.choice([.4, .6, 1., 1.2]); s = leer(t, km=km, sec=int(km*random.uniform(1300, 1600)))
        elif t == 'cindy': s = leer(t, rd=random.randint(11, 17), rp=random.randint(0, 29), min=20)
        else: s = leer(t, min=random.choice([45, 60, 90]))
        s['d'] = d.isoformat(); monat()['s'][f'zz{n}'] = s
    if random.random() < .3: monat()['w'][d.isoformat()] = {'kg': round(83 + random.random()*2, 1), 'bf': None, 'wc': None, 'del': False, 'u': U}
    d += D.timedelta(1)
os.makedirs(os.path.dirname(os.path.abspath(Z)), exist_ok=True)
json.dump({'app': 'trainingslog', 'v': 1, 'exported': ENDE.isoformat() + 'T12:00:00.000Z', 'settings': SETTINGS, 'months': M}, open(Z, 'w', encoding='utf-8'), ensure_ascii=False)
print(n, 'Trainings,', len(M), 'Monate ->', Z)
