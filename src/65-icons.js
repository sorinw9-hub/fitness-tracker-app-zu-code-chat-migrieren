// ---------- Icons (24px grid, 2px stroke, drawn for this app) ----------
const ICONS = {
  // training types
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  kettlebell: '<path d="M8.6 10.6V8.2a3.4 3.4 0 0 1 6.8 0v2.4"/><path d="M7.2 20.5a6 6 0 1 1 9.6 0z"/>',
  run: '<path d="M3 16.5 6.5 9l3.2 1.6 2.3-3.1 2.7 2.4 4.8 1.6c1.5.5 2.5 1.8 2.5 3.4v1.6H3z"/><path d="M3 20h18"/><path d="m10.5 13 1.5-1.5M13.5 13.6 15 12"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="m6 16 4-7h5l3 7M10 9l3 7h-7M14 6h2.5"/>',
  swim: '<path d="M2 15c1.7 0 1.7-1.5 3.3-1.5S7 15 8.7 15s1.6-1.5 3.3-1.5 1.7 1.5 3.3 1.5 1.7-1.5 3.4-1.5S20.3 15 22 15"/><path d="M2 19.5c1.7 0 1.7-1.5 3.3-1.5S7 19.5 8.7 19.5s1.6-1.5 3.3-1.5 1.7 1.5 3.3 1.5 1.7-1.5 3.4-1.5 1.6 1.5 3.3 1.5"/><circle cx="16" cy="6" r="2"/><path d="m6.5 11 4.2-3.2 2.6 2.4 2.7-.2"/>',
  shield: '<path d="M12 3 19.5 6v5.3c0 4.6-3.1 8.2-7.5 9.7-4.4-1.5-7.5-5.1-7.5-9.7V6z"/><path d="m8.8 12 2.2 2.2 4.3-4.4"/>',
  fist: '<path d="M7 11V8.2a1.7 1.7 0 0 1 3.4 0V11"/><path d="M10.4 10.5V7.4a1.7 1.7 0 0 1 3.4 0v3.4"/><path d="M13.8 10.5V8.3a1.7 1.7 0 0 1 3.4 0V13c0 4.3-2.7 7-6.6 7H9.8C7 20 5 18 5 15.2v-1.4c0-1.1.9-2 2-2h3.2a1.6 1.6 0 0 1 0 3.2H8.6"/>',
  whistle: '<circle cx="8.5" cy="14.5" r="5"/><path d="M11.4 10.4 21 7.5V11l-6.8 2.1"/><circle cx="8.5" cy="14.5" r="1.4"/><path d="M5.5 9.7 4.5 7.5"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 2.5h5M12 2.5V6M18.4 7.1l1.4-1.4"/>',
  belt: '<path d="M2.5 9.5h19v3.5h-19z"/><path d="M10 8h4v6.5h-4z"/><path d="m10.5 14.5-2 6M13.5 14.5l2 6"/>',
  lotus: '<circle cx="12" cy="5" r="2"/><path d="M4.5 10.5 12 12.5l7.5-2M12 12.5V16M7.5 21l4.5-5 4.5 5"/>',
  spark: '<path d="M12 3.5 13.9 10l6.6 2-6.6 2L12 20.5 10.1 14l-6.6-2 6.6-2z"/>',
  mountain: '<path d="M2.5 19.5 9 9.5l4 5.5 2.8-3.6 5.7 8.1z"/><path d="m7.7 11.5 1.8 1.6 1.4-1.2"/>',
  ball: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.7 2.3 4 5.1 4 8.5s-1.3 6.2-4 8.5M12 3.5C9.3 5.8 8 8.6 8 12s1.3 6.2 4 8.5"/>',
  bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  // ui
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  chart: '<path d="M3.5 17.5 9 12l4 4 7.5-7.5"/><path d="M15 8.5h5.5V14"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  list: '<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12"/><circle cx="4.3" cy="6.5" r=".6"/><circle cx="4.3" cy="12" r=".6"/><circle cx="4.3" cy="17.5" r=".6"/>',
  sliders: '<path d="M4 7h9M18 7h2M4 17h3M11 17h9"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9" cy="17" r="2.3"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M8 10a4 4 0 0 1 8 0"/><path d="m12 10 1.6-2.1"/>',
  flame: '<path d="M12 21a6.5 6.5 0 0 1-6.5-6.5c0-2.6 1.4-4.3 2.7-5.6 0 1.9.9 3.2 2.2 3.6C10 8.6 11.6 5.4 13.8 3c.2 3.3 4.7 5.9 4.7 11.5A6.5 6.5 0 0 1 12 21z"/>',
  medal: '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 3.5 11 9.5M15.5 3.5 13 9.5M8.5 3.5h7"/><path d="m12 12 .9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  route: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  up: '<path d="M12 19.5V5M5.8 11 12 4.8l6.2 6.2"/>',
  flag: '<path d="M5.5 21V3.8M5.5 4.6h12.6l-2.7 4.2 2.7 4.2H5.5"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  play: '<path d="M8 5.5 18.5 12 8 18.5z"/>',
  chev: '<path d="m9.5 6 6 6-6 6"/>',
  back: '<path d="m14.5 6-6 6 6 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  download: '<path d="M12 4v11.5M7.5 11l4.5 4.5 4.5-4.5M4.5 20h15"/>',
  upload: '<path d="M12 20V8.5M7.5 13 12 8.5l4.5 4.5M4.5 4h15"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M3.5 14.5h17M10 9.5v10"/>',
  watch: '<rect x="6.5" y="6.5" width="11" height="11" rx="3"/><path d="M9 6.5 9.8 3h4.4l.8 3.5M9 17.5l.8 3.5h4.4l.8-3.5M12 9.5V12l1.5 1"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  edit: '<path d="M4.5 19.5h4l10.2-10.2a2.8 2.8 0 0 0-4-4L4.5 15.5z"/><path d="m13.5 6.5 4 4"/>',
  repeat: '<path d="M4.5 11V9.5A3.5 3.5 0 0 1 8 6h11.5M16.5 3l3 3-3 3M19.5 13v1.5A3.5 3.5 0 0 1 16 18H4.5M7.5 21l-3-3 3-3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
};
// icons offered for training types, in picker order
const TYPE_ICONS = ['dumbbell', 'kettlebell', 'run', 'bike', 'swim', 'shield', 'fist', 'whistle', 'timer', 'belt', 'lotus', 'mountain', 'ball', 'bolt', 'heart', 'target', 'spark'];
const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.spark}</svg>`;
function guessIcon(name, kind) {
  const n = String(name || '').toLowerCase();
  const rules = [[/cindy|murph|fran|wod|amrap|crossfit|hiit|emom|tabata/, 'timer'], [/kraft|gym|fitness|hantel|bodybuild|muskel/, 'dumbbell'], [/kettle/, 'kettlebell'], [/lauf|run|jogg|sprint|marathon/, 'run'], [/rad|bike|cycl|spinning|mtb/, 'bike'], [/schwimm|swim|bahnen/, 'swim'], [/einsatz|polizei|dienst|schieß|schiess/, 'shield'], [/\bsv\b|selbstvert|box|kick|krav|mma|kampf/, 'fist'], [/judo|ringen|bjj|jiu|karate|aikido|gürtel/, 'belt'], [/sport|unterricht|schul|turn|leichtath/, 'whistle'], [/yoga|mobil|dehn|stretch|pilates/, 'lotus'], [/wander|hike|berg|kletter|boulder/, 'mountain'], [/fußball|fussball|basket|volley|hand|ball|tennis/, 'ball']];
  for (const [re, i] of rules) if (re.test(n)) return i;
  return kind === 'strength' ? 'dumbbell' : kind === 'distance' ? 'run' : kind === 'score' ? 'timer' : 'spark';
}
const typeIcon = t => (t && ICONS[t.icon] ? t.icon : guessIcon(t && t.name, t && t.kind));
// round icon avatar in the type colour
const avatar = (t, size = '') => `<span class="av ${size}" style="${tint(t)}">${ic(typeIcon(t))}</span>`;

