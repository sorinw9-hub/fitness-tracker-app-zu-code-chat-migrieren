// Kontrast von Schrift auf Bildern messen: je Textfeld dunkelste 5 % des Untergrunds gegen die Schriftfarbe. Optionen: in=#card-cal, z=Uhrzeit. Mit art=allg für beliebige Karten (Uhrzeit dann über die Auftragsoption um=), wl=weitere Wähler mit ; getrennt
const { execFileSync } = require('child_process');
module.exports = async (p, { out, name, f }) => {
  const w = ms => p.waitForTimeout(ms), q = f.in || '#card-cal';
  const allg = f.art === 'allg'; for (const z of (allg ? 'zzzzzzzzzzz-----' : f.z || '2026-12-27T08:40:00,2026-12-27T12:20:00,2026-12-27T15:55:00').split(',')) {
    if (f.end) { await p.evaluate(v => document.querySelector(`[data-act="end"][data-v="${v}"]`).click(), f.end); await w(900); }   // end=Trainingsart auf Ausdauer
    if (f.nav === '0') await p.addStyleTag({ content: 'nav,.fab{visibility:hidden!important}' });
    if (allg) { await p.evaluate(q => { __stage.hold(true); document.querySelector(q).scrollIntoView({ block: 'center', behavior: 'instant' }); }, q); await w(+f.wart || 4200); } else await p.evaluate(([z, q]) => { __stage._t.now = () => new Date(z); __stage.theme(); __stage.hold(true); document.querySelector(q).scrollIntoView({ block: 'center' }); const T = __steck._t; T.ein = null; if (T.C) T.C.ein = false; __steck.wach(); }, [z, q]); if (!allg) await w(2600);
    const T = await p.evaluate(([q, wl]) => { const c = document.querySelector(q), b = c.getBoundingClientRect(), o = []; const L = wl === '*' ? [...c.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !/STYLE|SCRIPT/.test(e.tagName) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('.vh-only,.sr')) : c.querySelectorAll(wl || 'h2,.note,text,.call span:not(.av),.call b'); for (const e of L) { const R = document.createRange(), tn = [...e.childNodes].find(n => n.nodeType === 3 && n.data.trim()); if (wl === '*' && tn) R.selectNodeContents(tn); const r = wl === '*' && tn && e.tagName !== 'text' ? R.getBoundingClientRect() : e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || e.closest('.av') || (wl === '*' && (r.left < b.left - 2 || r.right > b.right + 2))) continue; o.push([e.textContent.slice(0, 18), r.left - b.left, r.top - b.top, r.width, r.height, e.tagName === 'text' ? s.fill : s.color]); } return o; }, [q, (f.wl || (allg ? '*' : '')).replace(/;/g, ',')]);
    await p.addStyleTag({ content: `${q} *:not(canvas){color:transparent!important;fill:transparent!important;text-shadow:none!important}` }).then(h => p.__h = h);
    const n = `${out}/${name}-k.png`; await (await p.$(q)).screenshot({ path: n }); await p.__h.evaluate(e => e.remove());
    console.log('   ', name, z.slice(11, 16), execFileSync('python3', ['-c', `
import sys,json,re
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); T=json.loads(sys.argv[2]); s=im.width/float(sys.argv[3])
L=lambda c:sum(k*((v/255/12.92) if v/255<=.03928 else ((v/255+.055)/1.055)**2.4) for k,v in zip((.2126,.7152,.0722),c)); r=[]
for t,x,y,w,h,c in T:
  q=im.crop((max(0,int(x*s)),max(0,int(y*s)),int((x+w)*s)+1,int((y+h)*s)+1)); px=sorted(L(p) for p in (q.get_flattened_data() if hasattr(q,'get_flattened_data') else q.getdata())); a=L([float(v) for v in re.findall(r'[\\d.]+',c)[:3]]); b=px[len(px)//20]; hi=px[-len(px)//20]; m=px[len(px)//2]; k=lambda b:(max(a,b)+.05)/(min(a,b)+.05); r.append((round(min(k(b),k(m),k(hi)),2),t))
r.sort(); print(len(r),'Texte |',' | '.join(f'{k} {t}' for k,t in r[:7]))`, n, JSON.stringify(T), String((await (await p.$(q)).boundingBox()).width)]).toString().trim());
  }
};
