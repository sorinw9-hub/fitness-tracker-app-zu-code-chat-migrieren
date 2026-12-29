// Apple Health export reader: streams export.zip / export.xml, keeps workouts and body values
let lastP = -1;
const prog = p => { if (p - lastP >= 0.004 || p >= 1) { lastP = p; postMessage({ type: 'progress', p: Math.min(1, p) }); } };
const attrs = ln => { const o = {}; const re = /(\w+)="([^"]*)"/g; let m; while ((m = re.exec(ln))) o[m[1]] = m[2]; return o; };
const toISO = s => s && s.length >= 19 ? s.slice(0, 10) + 'T' + s.slice(11, 19) + (s.length >= 25 ? s.slice(20, 23) + ':' + s.slice(23, 25) : '') : null;
function dist(v, u) {
  const x = parseFloat(v); if (!isFinite(x) || x <= 0) return null;
  if (u === 'mi') return x * 1.609344; if (u === 'm') return x / 1000; if (u === 'yd') return x * 0.0009144; if (u === 'ft') return x * 0.0003048; if (u === 'cm') return x / 100000;
  return x;
}
function durMin(a) {
  const x = parseFloat(a.duration);
  if (isFinite(x) && x > 0) { const u = a.durationUnit || 'min'; return u === 's' ? x / 60 : u === 'hr' || u === 'h' ? x * 60 : x; }
  const s = Date.parse(toISO(a.startDate)), e = Date.parse(toISO(a.endDate));
  return isFinite(s) && isFinite(e) && e > s ? (e - s) / 60000 : null;
}
async function isZip(file) { const b = new Uint8Array(await file.slice(0, 4).arrayBuffer()); return b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4; }
async function findXml(file) {
  const tailLen = Math.min(file.size, 65557 + 20), tailOff = file.size - tailLen;
  const tail = new DataView(await file.slice(tailOff).arrayBuffer());
  let eo = -1; for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eo = i; break; }
  if (eo < 0) throw new Error('Die Datei ist kein lesbares ZIP-Archiv.');
  let n = tail.getUint16(eo + 10, true), cdSize = tail.getUint32(eo + 12, true), cdOff = tail.getUint32(eo + 16, true);
  if (n === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) {
    const lo = eo - 20;
    if (lo >= 0 && tail.getUint32(lo, true) === 0x07064b50) {
      const zo = Number(tail.getBigUint64(lo + 8, true)), z = new DataView(await file.slice(zo, zo + 56).arrayBuffer());
      if (z.getUint32(0, true) === 0x06064b50) { n = Number(z.getBigUint64(32, true)); cdSize = Number(z.getBigUint64(40, true)); cdOff = Number(z.getBigUint64(48, true)); }
    }
  }
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()), dec = new TextDecoder();
  let p = 0, best = null;
  for (let i = 0; i < n && p + 46 <= cd.byteLength; i++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const method = cd.getUint16(p + 10, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true);
    let cs = cd.getUint32(p + 20, true), us = cd.getUint32(p + 24, true), off = cd.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl));
    if (cs === 0xffffffff || us === 0xffffffff || off === 0xffffffff) {
      let q = p + 46 + nl; const end = q + xl;
      while (q + 4 <= end) {
        const id = cd.getUint16(q, true), sz = cd.getUint16(q + 2, true);
        if (id === 1) { let r = q + 4; if (us === 0xffffffff) { us = Number(cd.getBigUint64(r, true)); r += 8; } if (cs === 0xffffffff) { cs = Number(cd.getBigUint64(r, true)); r += 8; } if (off === 0xffffffff) { off = Number(cd.getBigUint64(r, true)); } }
        q += 4 + sz;
      }
    }
    if (/(^|\/)export\.xml$/i.test(name) && !/__MACOSX/.test(name)) { best = { method, cs, us, off, name }; break; }
    p += 46 + nl + xl + cl;
  }
  return best;
}
async function scan(textStream) {
  const reader = textStream.getReader(), workouts = [], kg = new Map(), bf = new Map(), wc = new Map();
  let rest = '', cur = null;
  const keep = (map, d, t, v) => { const o = map.get(d); if (!o || t < o.t) map.set(d, { t, v }); };
  const finish = () => {
    if (cur && cur.start) { const d = cur.start.slice(0, 10); if (/^\d{4}-\d{2}-\d{2}$/.test(d)) workouts.push({ id: 'ah' + cur.start.replace(/\D/g, '').slice(0, 14), a: cur.a, d, min: cur.min, km: cur.km != null ? Math.round(cur.km * 1000) / 1000 : null, hr: cur.hr, hm: cur.hm }); }
    cur = null;
  };
  const handle = ln => {
    const i = ln.indexOf('<'); if (i < 0) return;
    if (ln.startsWith('<Record ', i)) {
      const ti = ln.indexOf('type="', i); if (ti < 0) return;
      const type = ln.slice(ti + 6, ln.indexOf('"', ti + 6));
      if (type !== 'HKQuantityTypeIdentifierBodyMass' && type !== 'HKQuantityTypeIdentifierBodyFatPercentage' && type !== 'HKQuantityTypeIdentifierWaistCircumference') return;
      const a = attrs(ln), d = (a.startDate || '').slice(0, 10); let v = parseFloat(a.value);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !isFinite(v)) return;
      if (type === 'HKQuantityTypeIdentifierBodyMass') { if (a.unit === 'lb') v *= 0.45359237; else if (a.unit === 'g') v /= 1000; if (v > 20 && v < 400) keep(kg, d, a.startDate, Math.round(v * 100) / 100); }
      else if (type === 'HKQuantityTypeIdentifierBodyFatPercentage') { if (v <= 1) v *= 100; if (v > 1 && v < 75) keep(bf, d, a.startDate, Math.round(v * 10) / 10); }
      else { if (a.unit === 'in') v *= 2.54; else if (a.unit === 'm') v *= 100; else if (a.unit === 'mm') v /= 10; if (v > 30 && v < 250) keep(wc, d, a.startDate, Math.round(v * 10) / 10); }
      return;
    }
    if (ln.startsWith('<Workout ', i)) {
      if (cur) finish();
      const a = attrs(ln);
      cur = { a: (a.workoutActivityType || 'Other').replace('HKWorkoutActivityType', ''), start: a.startDate || '', min: durMin(a), km: dist(a.totalDistance, a.totalDistanceUnit), stat: false, hr: null, hm: null };
      if (/\/>\s*$/.test(ln)) finish();
      return;
    }
    if (!cur) return;
    if (ln.startsWith('<WorkoutStatistics ', i)) {
      const a = attrs(ln), t = a.type || '';
      if (/Distance(WalkingRunning|Cycling|Swimming|DownhillSnowSports|Wheelchair|CrossCountrySkiing|Paddle|Rowing|SkatingSports)/.test(t) && a.sum) { const km = dist(a.sum, a.unit); if (km != null && !cur.stat) { cur.km = km; cur.stat = true; } }
      else if (t === 'HKQuantityTypeIdentifierHeartRate' && a.average) { const h = Math.round(parseFloat(a.average)); if (h > 30 && h < 230) cur.hr = h; }
    } else if (ln.startsWith('<MetadataEntry ', i)) {
      const a = attrs(ln);
      if (a.key === 'HKElevationAscended') { const m = /([\d.]+)\s*(cm|m|ft)?/.exec(a.value || ''); if (m) { let v = parseFloat(m[1]); if (m[2] === 'cm') v /= 100; else if (m[2] === 'ft') v *= 0.3048; if (isFinite(v)) cur.hm = Math.round(v); } }
    } else if (ln.startsWith('</Workout>', i)) finish();
  };
  for (; ;) {
    const { value, done } = await reader.read(); if (done) break;
    const lines = (rest + value).split('\n'); rest = lines.pop(); for (const ln of lines) handle(ln);
  }
  if (rest) handle(rest); if (cur) finish();
  const flat = m => [...m.entries()].map(([d, o]) => [d, o.v]).sort((a, b) => a[0] < b[0] ? -1 : 1);
  return { workouts, body: { kg: flat(kg), bf: flat(bf), wc: flat(wc) } };
}
self.onmessage = async ev => {
  const file = ev.data.file;
  try {
    let src, total;
    if (await isZip(file)) {
      const ent = await findXml(file);
      if (!ent) throw new Error('Im ZIP wurde keine export.xml gefunden.');
      const lh = new DataView(await file.slice(ent.off, ent.off + 30).arrayBuffer());
      if (lh.getUint32(0, true) !== 0x04034b50) throw new Error('Das ZIP-Archiv ist beschädigt.');
      const start = ent.off + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      src = file.slice(start, start + ent.cs).stream(); total = ent.cs;
      if (ent.method !== 8 && ent.method !== 0) throw new Error('Diese ZIP-Kompression wird nicht unterstützt. Entpacke die Datei und wähle die export.xml.');
      let read = 0; src = src.pipeThrough(new TransformStream({ transform(ch, c) { read += ch.byteLength; prog(read / total); c.enqueue(ch); } }));
      if (ent.method === 8) src = src.pipeThrough(new DecompressionStream('deflate-raw'));
    } else {
      total = file.size; let read = 0;
      src = file.stream().pipeThrough(new TransformStream({ transform(ch, c) { read += ch.byteLength; prog(read / total); c.enqueue(ch); } }));
    }
    const res = await scan(src.pipeThrough(new TextDecoderStream()));
    prog(1); postMessage({ type: 'done', res });
  } catch (e) { postMessage({ type: 'error', msg: String((e && e.message) || e) }); }
};

