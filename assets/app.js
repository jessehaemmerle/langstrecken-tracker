// Langstrecke & Tourenwagen: the widget as a page. Loads data/races.json (refreshed by a GitHub Action),
// ticks the countdowns every second and fetches new data every few minutes while the page is open.
import { DAY, fmt, wd, dm, dShort, hm, state, big, shortLeft, split, daylight, topo, layers, esc, zoneName, offsetH } from './lib.js';

const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Vienna';
const ZONE = zoneName(TZ);
const REFRESH_MS = 10 * 60 * 1000;
const CATS = [['alle', 'Alle'], ['lang', 'Langstrecke'], ['tour', 'Tourenwagen']];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

const S = { data: null, tracks: {}, cat: 'alle', series: null, past: false, open: null, fetched: 0, error: null, nextId: null, opener: null };
const $ = sel => document.querySelector(sel);
const safeUrl = u => (/^https:\/\//.test(u || '') ? u : '#');

// ---------- data ----------
async function load(first) {
  try {
    const bust = first ? '' : '?t=' + Date.now();
    const [races, tracks] = await Promise.all([
      fetch('data/races.json' + bust, { cache: first ? 'default' : 'no-store' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
      fetch('data/tracks.json' + bust, { cache: first ? 'default' : 'no-store' }).then(r => (r.ok ? r.json() : {})).catch(() => ({})),
    ]);
    const changed = !S.data || races.generated !== S.data.generated || Object.keys(tracks).length !== Object.keys(S.tracks).length;
    S.data = races; S.tracks = tracks; S.fetched = Date.now(); S.error = null;
    if (changed) render(); else renderFoot();
  } catch (e) {
    S.error = e.message;
    if (!S.data) { $('#main').innerHTML = `<div class="empty">Der Rennkalender konnte nicht geladen werden (${esc(e.message)}). Die Seite versucht es in ein paar Minuten erneut.</div>`; $('#main').removeAttribute('aria-busy'); }
    else renderFoot();
  }
}

const all = () => (S.data ? S.data.events : []);
const matches = e => (S.cat === 'alle' || e.cat === S.cat) && (!S.series || e.series.includes(S.series));
// Series with races in the season on show, endurance first, then by number of races.
const seriesList = () => {
  const m = new Map();
  for (const e of seasonOf(all(), Date.now()).events) e.series.forEach((id, i) => { if (!m.has(id)) m.set(id, { id, name: e.seriesName.split(' · ')[i] || id, cat: e.cat, n: 0 }); m.get(id).n++; });
  return [...m.values()].filter(s => S.cat === 'alle' || s.cat === S.cat).sort((a, b) => (a.cat === b.cat ? b.n - a.n : a.cat === 'lang' ? -1 : 1));
};
const yearOf = ms => +fmt(ms, TZ, { year: 'numeric' });
// The season on show: the year of the next race; finished races of earlier years drop out.
function seasonOf(list, now) {
  const next = list.find(e => Date.parse(e.end) > now);
  const year = next ? yearOf(Date.parse(next.start)) : yearOf(now);
  return { year, events: list.filter(e => yearOf(Date.parse(e.start)) === year || Date.parse(e.end) > now) };
}

// ---------- drawing ----------
function ribbon(e, sw, unit, label = true) {
  const t = S.tracks[e.circuitId];
  if (!t) return flag(e, label);
  const paths = layers(e.colors, unit).map(l => `<path d="${t.d}" stroke="${l.c}" stroke-width="${sw}" transform="translate(${l.off.toFixed(1)} ${l.off.toFixed(1)})"/>`).join('');
  return `<svg class="rib" viewBox="${t.vb}" preserveAspectRatio="xMidYMid meet" ${label ? `role="img" aria-label="Streckenverlauf ${esc(e.short)} in den Farben von ${esc(e.land)}"` : 'aria-hidden="true"'}>${paths}</svg>`;
}
function flag(e, label = true) {
  const c1 = e.colors[0], c2 = e.colors[1] || c1;
  return `<svg class="rib" viewBox="0 0 100 100" ${label ? `role="img" aria-label="Zielflagge in den Farben von ${esc(e.land)}"` : 'aria-hidden="true"'}><g transform="translate(14 22) scale(0.72)"><path d="M14,8 L14,92" stroke="${c1}" stroke-width="5" stroke-linecap="round"/><path d="M16,12 Q38,4 58,12 Q76,20 92,12 L92,52 Q76,60 58,52 Q38,44 16,52 Z" fill="${c2}" fill-opacity="0.45"/><rect x="16" y="12" width="19" height="13.3" fill="${c1}"/><rect x="54" y="12" width="19" height="13.3" fill="${c1}"/><rect x="35" y="25.3" width="19" height="13.3" fill="${c1}"/><rect x="73" y="25.3" width="19" height="13.3" fill="${c1}"/><rect x="16" y="38.6" width="19" height="13.3" fill="${c1}"/><rect x="54" y="38.6" width="19" height="13.3" fill="${c1}"/></g></svg>`;
}
const topoSvg = (e, cls = '') => `<svg class="topo ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${topo(seed(e))}"/></svg>`;
const seed = e => { let h = 0; for (const ch of e.circuitId) h = (h * 31 + ch.charCodeAt(0)) % 997; return h % 19; };

const when = (e, now) => {
  const st = state(e, now), s = Date.parse(e.start), en = Date.parse(e.end);
  if (st === 'live') return `Live · Ziel ~${hm(en, TZ)}`;
  if (st === 'done') return `${wd(s, TZ)} ${dShort(s, TZ)} · gefahren`;
  return `${wd(s, TZ)} ${dShort(s, TZ)} · ~${hm(s, TZ)}`;
};
const dur = e => (e.touring ? `${e.races} Rennen à ${Math.round(e.hours * 60)} min` : e.races > 1 ? `${e.races} × ${fmtH(e.hours)}` : fmtH(e.hours));
const fmtH = h => (h >= 1 && Number.isInteger(h) ? h + ' h' : Math.floor(h) + ' h ' + Math.round((h % 1) * 60) + ' min').replace(/^0 h /, '');
const durLong = e => (e.touring ? `${e.races} Rennen à ${Math.round(e.hours * 60)} min` : e.races > 1 ? `${e.races} Rennen à ${fmtH(e.hours)}` : Number.isInteger(e.hours) ? `${e.hours} Stunden` : fmtH(e.hours)) + (e.hoursKnown ? '' : ' (geschätzt)');
const cd = (e, kind) => `data-cd="${esc(e.id)}" data-kind="${kind}"`;
const liveBadge = (e, now) => (state(e, now) === 'live' ? '<span class="live-badge">Live</span>' : '');

// Weekend schedule, in the viewer's time.
function sessions(e) {
  const s = Date.parse(e.start), en = Date.parse(e.end), first = Date.parse(e.firstDay || e.from + 'T12:00:00Z');
  const day = ms => wd(ms, TZ) + ' ' + dm(ms, TZ);
  const out = [];
  const raceDay = dayIndex(s);
  if (dayIndex(first) < raceDay) out.push({ day: day(first), what: 'Freies Training', time: 'Zeit folgt' });
  if (!e.touring && e.races === 1) {
    out.push({ day: day(s - DAY), what: 'Qualifying', time: 'Zeit folgt' });
    out.push({ day: day(s), what: 'Rennstart', time: 'ca. ' + hm(s, TZ) });
    out.push({ day: day(en), what: 'Zielflagge', time: 'ca. ' + hm(en, TZ) });
  } else if (!e.touring) {
    out.push({ day: day(s), what: 'Rennen 1', time: 'ca. ' + hm(s, TZ) });
    out.push({ day: day(en), what: 'Rennen ' + e.races, time: 'ca. ' + hm(en - e.hours * 36e5, TZ) });
  } else {
    const lastStart = en - e.hours * 36e5;
    if (dayIndex(lastStart) === raceDay) out.push({ day: day(s), what: e.races > 1 ? `Rennen 1–${e.races}` : 'Rennen', time: 'ab ca. ' + hm(s, TZ) });
    else {
      out.push({ day: day(s), what: 'Qualifying · Rennen 1', time: 'ca. ' + hm(s, TZ) });
      out.push({ day: day(lastStart), what: e.races > 2 ? `Rennen 2–${e.races}` : 'Rennen 2', time: 'ca. ' + hm(lastStart, TZ) });
    }
  }
  return out;
}
const dayIndex = ms => Math.floor((ms + offsetH(ms, TZ) * 36e5) / DAY);

// ---------- page ----------
function render() {
  const now = Date.now();
  const main = $('#main');
  main.removeAttribute('aria-busy');
  const vis = all().filter(matches);
  const up = vis.filter(e => Date.parse(e.end) > now);
  const next = up[0] || null;
  S.nextId = next ? next.id : null;
  const { year: season, events: inSeason } = seasonOf(vis, now);
  const pool = seasonOf(all(), now).events;
  const done = inSeason.filter(e => Date.parse(e.end) <= now);

  $('#season').textContent = `Saison ${season} · ${inSeason.length} Rennen`;
  $('#cats').innerHTML = CATS.map(([k, l]) => `<button type="button" data-cat="${k}" aria-pressed="${S.cat === k}">${l}<span class="n">${k === 'alle' ? pool.length : pool.filter(e => e.cat === k).length}</span></button>`).join('');
  const sl = seriesList();
  $('#series').innerHTML = sl.length > 1 ? [`<button type="button" data-series="" aria-pressed="${!S.series}">Alle Serien</button>`, ...sl.map(s => `<button type="button" data-series="${esc(s.id)}" aria-pressed="${S.series === s.id}">${esc(s.name)}</button>`)].join('') : '';

  if (!next) {
    main.innerHTML = `<div class="empty">Für diese Auswahl steht gerade kein Rennen an. Der Kalender der nächsten Saison erscheint hier, sobald die Serien ihn veröffentlichen.</div>` + grid(done, now, true);
    renderFoot();
    return;
  }

  const rest = up.slice(1, 9);
  const months = Array.from({ length: 12 }, (_, i) => inSeason.filter(e => yearOf(Date.parse(e.start)) === season && +fmt(Date.parse(e.start), TZ, { month: 'numeric' }) === i + 1).reduce((a, e) => a + e.raceHours, 0));
  const mmax = Math.max(1, ...months), nm = +fmt(Date.parse(next.start), TZ, { month: 'numeric' }) - 1;

  main.innerHTML = `
  <div class="lead">
    <section class="card" aria-labelledby="next-name">
      ${topoSvg(next)}
      <div class="hero">
        <div class="hero-text">
          <div class="hero-land">${esc(next.land)} ${liveBadge(next, now)}</div>
          <h2 class="hero-name" id="next-name">${esc(next.name)}</h2>
          <div class="big num" ${cd(next, 'big')} aria-label="${esc(ariaLeft(next, now))}">${big(next, now, TZ)}</div>
          <div class="hero-meta num">${esc(next.seriesName)} · ${esc(dur(next))}</div>
          <div class="hero-when num" ${cd(next, 'when')}>${when(next, now)}</div>
          <div class="actions">
            <button type="button" class="btn primary" data-open="${esc(next.id)}">Startzeiten &amp; Details</button>
            <a class="btn" href="${esc(safeUrl(next.url))}" target="_blank" rel="noopener">Zur Rennseite ↗</a>
          </div>
        </div>
        <div class="hero-rib">${ribbon(next, 13, 18)}</div>
      </div>
      <div class="after">
        <h2>Danach</h2>
        ${rest.map(e => `<button type="button" class="row" data-open="${esc(e.id)}">
          <span class="datechip num">${dShort(Date.parse(e.start), TZ)}</span>
          <span class="mini">${ribbon(e, 34, 30, false)}</span>
          <span class="nm">${esc(e.name)}</span>
          <span class="ser">${esc(e.seriesName)}</span>
          <span class="left num" ${cd(e, 'short')}>${shortLeft(e, now, TZ)}</span>
        </button>`).join('') || '<p class="quiet">Danach ist die Saison für diese Auswahl vorbei.</p>'}
        ${up.length > 9 ? `<div class="more"><a href="#alle">Alle ${up.length} kommenden Rennen</a></div>` : ''}
      </div>
    </section>

    <aside class="side" aria-label="Nächstes Rennen kompakt">
      <button type="button" class="tile" data-open="${esc(next.id)}" aria-label="${esc(next.name)}: Details öffnen">
        ${topoSvg(next)}
        <span class="tr">${ribbon(next, 22, 30, false)}</span>
        <span class="tx"><span class="s1">${esc(next.short)}</span><span class="s2 num" ${cd(next, 'big')}>${big(next, now, TZ)}</span><span class="s3 num" ${cd(next, 'when')}>${when(next, now)}</span></span>
      </button>
      <div class="well">
        <h2>Rennstunden ${season} je Monat</h2>
        <div class="bars" role="img" aria-label="${esc(months.map((h, i) => `${MONTHS[i]} ${Math.round(h)} Stunden`).join(', '))}">
          ${months.map((h, i) => `<span class="bar${i === nm ? ' on' : ''}" aria-hidden="true"><span class="v num">${Math.round(h)}</span><span class="b" style="height:${(h / mmax * 100).toFixed(0)}%"></span></span>`).join('')}
        </div>
        <div class="months" aria-hidden="true">${'JFMAMJJASOND'.split('').map((l, i) => `<span class="${i === nm ? 'on' : ''}">${l}</span>`).join('')}</div>
      </div>
      <div class="well">
        <h2>Rennwochenende ${esc(next.short)} · ${ZONE.adj}</h2>
        ${sessions(next).map(x => `<div class="sess"><span class="d">${x.day}</span><span class="w">${x.what}</span><span class="t num">${x.time}</span></div>`).join('')}
      </div>
      <div class="well sub">
        <h2>Im eigenen Kalender</h2>
        <p>Alle Rennen als Abo: Der Kalender auf Handy oder Rechner aktualisiert sich mit dieser Seite.</p>
        <div class="actions"><a class="btn primary" href="${webcal()}">Kalender abonnieren</a><a class="btn" href="data/kalender.ics" download>.ics laden</a></div>
      </div>
    </aside>
  </div>
  ${grid(inSeason, now, false, done.length)}`;
  renderFoot();
  if (S.open) openDrawer(S.open, false);
}

function grid(list, now, onlyPast, doneCount = 0) {
  const shown = list.filter(e => S.past || onlyPast || Date.parse(e.end) > now);
  let lastM = '';
  const cards = shown.map(e => {
    const s = Date.parse(e.start), m = MONTHS[+fmt(s, TZ, { month: 'numeric' }) - 1] + ' ' + yearOf(s);
    const head = m !== lastM ? `<h3 class="month-h">${m}</h3>` : '';
    lastM = m;
    const st = state(e, now);
    return head + `<button type="button" class="mw${st === 'done' ? ' done' : ''}" data-open="${esc(e.id)}">
      ${topoSvg(e)}
      <span class="tx">
        <span class="l1">${esc(e.land)} · ${esc(e.seriesName)}</span>
        <span class="l2">${esc(e.name)}</span>
        <span class="sp"></span>
        <span class="l3 num" ${cd(e, 'short')}>${shortLeft(e, now, TZ)}</span>
        <span class="l4 num" ${cd(e, 'when')}>${when(e, now)}</span>
      </span>
      <span class="rb">${ribbon(e, 26, 30, false)}</span>
    </button>`;
  }).join('');
  return `
  <div class="grid-head" id="alle"><h2>Alle Strecken</h2><span>Antippen für Startzeiten, Zeitplan und Tag/Nacht</span></div>
  <section class="grid" aria-label="Alle Rennen">
    ${cards || '<div class="empty">Keine Rennen in dieser Auswahl.</div>'}
  </section>
  ${doneCount ? `<button type="button" class="btn toggle-past" data-past>${S.past ? 'Gefahrene Rennen ausblenden' : `Gefahrene Rennen zeigen (${doneCount})`}</button>` : ''}`;
}

function renderFoot() {
  const d = S.data;
  if (!d) return;
  const gen = Date.parse(d.generated), ageH = (Date.now() - gen) / 36e5;
  const stale = ageH > 30 || S.error;
  const bad = d.sources.filter(s => s.status !== 'ok' && s.status !== 'keine Seite');
  const srcs = d.sources.filter(s => s.status === 'ok').map(s => `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.name)} ${s.year}</a>`).join(', ');
  $('#foot').innerHTML = `
    <p class="status${stale ? ' stale' : ''}"><span class="dot" aria-hidden="true"></span>Daten vom ${fmt(gen, TZ, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}${S.error ? ' · neue Daten gerade nicht erreichbar' : ''}${ageH > 30 ? ' · die automatische Aktualisierung hängt seit über einem Tag' : ''}. Die Seite lädt neue Daten alle 10 Minuten, der Kalender selbst wird alle 3 Stunden aus Wikipedia neu erstellt.</p>
    ${bad.length ? `<p>Zuletzt nicht lesbar, daher mit älterem Stand: ${bad.map(s => esc(s.name + ' ' + s.year)).join(', ')}.</p>` : ''}
    <p>Startzeiten geschätzt nach früheren Ausgaben, die Veranstalter bestätigen sie später · Zeiten in ${ZONE.adj} · Termine: Wikipedia-Saisonseiten (${srcs}) · Strecken © OpenStreetMap-Mitwirkende (ODbL) · Höhenlinien dekorativ</p>`;
}

const ariaLeft = (e, now) => {
  const st = state(e, now), ms = (st === 'live' ? Date.parse(e.end) : Date.parse(e.start)) - now, x = split(ms);
  if (st === 'live') return `Läuft, noch ${x.d * 24 + +x.h} Stunden ${+x.m} Minuten bis zur Zielflagge`;
  if (st === 'done') return 'Vorbei';
  return `Start in ${x.d} Tagen ${+x.h} Stunden`;
};
const webcal = () => { const u = new URL('data/kalender.ics', location.href); return u.protocol === 'https:' ? 'webcal://' + u.host + u.pathname : u.href; };

// ---------- detail drawer ----------
function openDrawer(id, focus = true) {
  const e = all().find(x => x.id === id);
  if (!e) { S.open = null; return; }
  if (focus && !S.open) S.opener = document.activeElement;
  S.open = id;
  writeHash();
  const now = Date.now(), s = Date.parse(e.start), en = Date.parse(e.end), st = state(e, now);
  const off = offsetH(s, e.tz) - offsetH(s, TZ);
  const dl = !e.touring ? daylight(e) : null;
  const C = { day: '#F6C453', dusk: '#E07B39', night: '#26336B' }, T = { day: 'Tag', dusk: 'Dämmerung', night: 'Nacht' };
  const coords = e.lat != null ? `${Math.abs(e.lat).toFixed(2).replace('.', ',')}° ${e.lat >= 0 ? 'N' : 'S'} · ${Math.abs(e.lon).toFixed(2).replace('.', ',')}° ${e.lon >= 0 ? 'O' : 'W'}` : '';
  $('#drawer-root').innerHTML = `
    <div class="scrim" data-close></div>
    <div class="drawer" role="dialog" aria-modal="true" aria-labelledby="d-name">
      <div class="in">
        ${topoSvg(e)}
        <div class="bar1"><span class="quiet">${esc(e.seriesName)}${e.round ? ' · Runde ' + esc(e.round) : ''} · ${esc(e.land)}</span><button type="button" class="close" data-close aria-label="Schließen">×</button></div>
        <div style="position:relative">
          <h2 id="d-name">${esc(e.name)} ${liveBadge(e, now)}</h2>
          ${e.title && e.title !== e.name ? `<div class="title">${esc(e.title)}</div>` : ''}
          <div class="bigd num" ${cd(e, 'big')}>${big(e, now, TZ)}</div>
          <div class="quiet num" ${cd(e, 'drawer')}>${drawerLine(e, now)}</div>
        </div>
        <div class="rib-l">${ribbon(e, 14, 18)}</div>
        <div class="coords">${esc(e.circuit)}${coords ? ' · ' + coords : ''}</div>
        <div class="tiles">
          <div><div class="k">Start (${ZONE.city})</div><div class="v num">${wd(s, TZ)} ${dm(s, TZ)} · ca. ${hm(s, TZ)}</div></div>
          <div><div class="k">${e.touring || e.races > 1 ? 'Letztes Rennen endet' : 'Zielflagge'} (${ZONE.city})</div><div class="v num">${wd(en, TZ)} ${dm(en, TZ)} · ca. ${hm(en, TZ)}</div></div>
          <div><div class="k">Vor Ort</div><div class="v num">ca. ${hm(s, e.tz)} Ortszeit</div><div class="x">${off === 0 ? 'gleiche Zeit wie ' + ZONE.city : (off > 0 ? '+' : '−') + String(Math.abs(off)).replace('.', ',') + ' h zu ' + ZONE.city}</div></div>
          <div><div class="k">Dauer</div><div class="v">${esc(durLong(e))}</div></div>
          <div><div class="k">Runde</div><div class="v">${e.len ? e.len.toFixed(2).replace('.', ',') + ' km' : '–'}${e.turns ? ' · ' + e.turns + ' Kurven' : ''}</div></div>
          <div><div class="k">Klassen</div><div class="v s">${esc(e.classes)}</div></div>
        </div>
        <div class="box">
          <div class="h">Zeitplan · ${ZONE.adj}</div>
          ${sessions(e).map(x => `<div class="sess"><span class="d num">${x.day}</span><span class="w">${x.what}</span><span class="t num">${x.time}</span></div>`).join('')}
        </div>
        ${dl ? `<div class="box dn">
          <div class="h"><span style="color:var(--ink-70)">Tag &amp; Nacht an der Strecke</span><b>${dl.pct} % dunkel</b></div>
          <div class="strip" role="img" aria-label="${esc(dl.segs.map(g => hm(g.at, e.tz) + ' ' + T[g.kind]).join(', '))}">${dl.segs.map(g => `<span title="${hm(g.at, e.tz)} Ortszeit · ${T[g.kind]}" style="background:${C[g.kind]}"></span>`).join('')}</div>
          <div class="ends num"><span>ca. ${hm(s, e.tz)} Ortszeit</span><span>ca. ${hm(e.races > 1 ? s + e.hours * 36e5 : en, e.tz)}</span></div>
        </div>` : ''}
        <div class="actions" style="margin-top:0">
          <a class="btn primary" href="${esc(safeUrl(e.url))}" target="_blank" rel="noopener">Zur Rennseite ↗</a>
          <button type="button" class="btn" data-ics="${esc(e.id)}">In Kalender eintragen</button>
        </div>
        <div class="fine">${e.note ? esc(e.note) + ' · ' : ''}Startzeit geschätzt${dl ? ' · Dunkelheit aus dem Sonnenstand an der Strecke berechnet' : ''}${st === 'done' ? ' · Rennen ist vorbei' : ''}</div>
      </div>
    </div>`;
  document.body.style.overflow = 'hidden';
  if (focus) $('.drawer .close').focus();
}
const drawerLine = (e, now) => {
  const st = state(e, now);
  if (st === 'done') return when(e, now);
  const x = split((st === 'live' ? Date.parse(e.end) : Date.parse(e.start)) - now);
  return `${when(e, now)} · ${st === 'live' ? 'Ziel in' : 'noch'} ${x.d} T ${x.h}:${x.m}:${x.s}`;
};
function closeDrawer() {
  S.open = null;
  $('#drawer-root').innerHTML = '';
  document.body.style.overflow = '';
  writeHash();
  if (S.opener && document.contains(S.opener)) S.opener.focus();
  S.opener = null;
}
function icsFor(e) {
  const st = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const x = s => String(s).replace(/[\\;,]/g, m => '\\' + m);
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//langstrecken-tracker//DE', 'BEGIN:VEVENT', `UID:${e.id}@langstrecken-tracker`, `DTSTAMP:${st(Date.now())}`, `DTSTART:${st(e.start)}`, `DTEND:${st(e.end)}`, `SUMMARY:${x(e.name + ' · ' + e.seriesName)}`, `LOCATION:${x(e.circuit + ', ' + e.land)}`, `DESCRIPTION:${x('Startzeit geschätzt. ' + e.url)}`, `URL:${e.url}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
  a.download = e.id + '.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- ticking ----------
function tick() {
  const now = Date.now();
  if (S.nextId) {
    const n = all().find(e => e.id === S.nextId);
    if (n && state(n, now) === 'done') return render(); // the race ended: move on to the next one
  }
  for (const el of document.querySelectorAll('[data-cd]')) {
    const e = all().find(x => x.id === el.dataset.cd);
    if (!e) continue;
    const k = el.dataset.kind;
    const v = k === 'big' ? big(e, now, TZ) : k === 'short' ? shortLeft(e, now, TZ) : k === 'when' ? when(e, now) : drawerLine(e, now);
    if (el.textContent !== v) el.textContent = v;
    if (k === 'big' && el.hasAttribute('aria-label')) el.setAttribute('aria-label', ariaLeft(e, now));
  }
}

// ---------- state in the address ----------
function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  S.cat = CATS.some(([k]) => k === p.get('kat')) ? p.get('kat') : 'alle';
  S.series = p.get('serie') || null;
  S.past = p.get('gefahren') === '1';
  S.open = p.get('rennen') || null;
}
function writeHash() {
  const p = new URLSearchParams();
  if (S.cat !== 'alle') p.set('kat', S.cat);
  if (S.series) p.set('serie', S.series);
  if (S.past) p.set('gefahren', '1');
  if (S.open) p.set('rennen', S.open);
  const h = p.toString();
  history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
}

// ---------- events ----------
document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-open],[data-close],[data-cat],[data-series],[data-past],[data-ics],a[href="#alle"]');
  if (!t) return;
  if (t.matches('a[href="#alle"]')) { ev.preventDefault(); $('#alle').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  if (t.dataset.open) return openDrawer(t.dataset.open);
  if (t.hasAttribute('data-close')) return closeDrawer();
  if (t.dataset.ics) return icsFor(all().find(e => e.id === t.dataset.ics));
  if (t.dataset.cat) { S.cat = t.dataset.cat; if (S.series && !seriesList().some(s => s.id === S.series)) S.series = null; }
  else if ('series' in t.dataset) S.series = t.dataset.series || null;
  else if (t.hasAttribute('data-past')) S.past = !S.past;
  writeHash();
  render();
});
document.addEventListener('keydown', ev => {
  if (!S.open) return;
  if (ev.key === 'Escape') closeDrawer();
  if (ev.key === 'Tab') { // keep focus inside the dialog
    const f = [...document.querySelectorAll('.drawer a[href], .drawer button')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  }
});
window.addEventListener('hashchange', () => { const was = S.open; readHash(); render(); if (!S.open && was) closeDrawer(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - S.fetched > 2 * 60 * 1000) load(false); });

readHash();
load(true);
setInterval(tick, 1000);
setInterval(() => { if (!document.hidden) load(false); }, REFRESH_MS);
