// Wikitext helpers: find a season's calendar table, expand it into a grid, clean cell text, read dates.
// No dependencies, so the GitHub Action needs nothing but Node.

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8,
  september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

export function stripRefs(s) {
  return s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>/]*\/>/gi, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
}

// Split on a separator only where no {{ }} or [[ ]] is open.
export function splitTop(s, sep) {
  const out = [];
  let depthT = 0, depthL = 0, cur = '';
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (two === '{{') { depthT++; cur += two; i++; continue; }
    if (two === '}}' && depthT) { depthT--; cur += two; i++; continue; }
    if (two === '[[') { depthL++; cur += two; i++; continue; }
    if (two === ']]' && depthL) { depthL--; cur += two; i++; continue; }
    if (!depthT && !depthL && s.startsWith(sep, i)) { out.push(cur); cur = ''; i += sep.length - 1; continue; }
    cur += s[i];
  }
  out.push(cur);
  return out;
}

const openDepth = s => {
  let d = 0;
  for (let i = 0; i < s.length - 1; i++) {
    const two = s.slice(i, i + 2);
    if (two === '{{' || two === '[[') { d++; i++; } else if ((two === '}}' || two === ']]') && d > 0) { d--; i++; }
  }
  return d;
};

// "rowspan="3" align=center | text" -> attributes + content.
export function splitCell(raw) {
  const parts = splitTop(raw, '|');
  const ATTR = /^\s*(([\w-]+\s*=\s*("[^"]*"|'[^']*'|[^\s|]+)|nowrap|bgcolor|class)\s*)+$/i;
  if (parts.length > 1 && ATTR.test(parts[0]) && /=/.test(parts[0]) || parts.length > 1 && /^\s*nowrap\s*$/i.test(parts[0])) {
    const attrs = parts[0];
    const num = k => { const m = attrs.match(new RegExp(k + '\\s*=\\s*["\']?(\\d+)')); return m ? +m[1] : 1; };
    return { rowspan: num('rowspan'), colspan: num('colspan'), text: parts.slice(1).join('|') };
  }
  return { rowspan: 1, colspan: 1, text: raw };
}

// Locate the first table after a "Calendar"/"Schedule" heading; return its raw text.
export function findCalendarTable(wt) {
  const heads = [...wt.matchAll(/^(={2,4})\s*([^=\n]+?)\s*\1\s*$/gm)];
  const h = heads.find(m => /^(race |season |provisional )?(calendar|schedule)( and results)?$/i.test(m[2].trim()))
    || heads.find(m => /calendar|schedule/i.test(m[2]));
  if (!h) return null;
  const nextHead = heads.find(m => m.index > h.index && m[1].length <= h[1].length);
  const end = nextHead ? nextHead.index : wt.length;
  const lines = wt.slice(h.index, end).split('\n');
  let depth = 0, buf = null;
  for (const line of lines) {
    const t = line.trimStart();
    if (t.startsWith('{|')) { depth++; if (depth === 1) buf = []; }
    if (buf) buf.push(line);
    if (t.startsWith('|}')) { depth--; if (depth === 0 && buf) return buf.join('\n'); }
  }
  return null;
}

// Parse a wikitable into rows of { text, header } cells with rowspan/colspan expanded.
export function parseTable(tableText) {
  const rows = [];
  let row = null, cell = null;
  const lines = tableText.split('\n');
  const pushCells = (line, header) => {
    const chunks = [];
    for (const piece of splitTop(line, '||')) chunks.push(...(header ? splitTop(piece, '!!') : [piece]));
    for (const c of chunks) {
      const sc = splitCell(c);
      cell = { ...sc, header };
      row.push(cell);
    }
  };
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (cell && openDepth(cell.text) > 0) { cell.text += '\n' + line; continue; }
    if (t.startsWith('|}')) break;
    if (t.startsWith('|+')) { cell = null; continue; }
    if (t.startsWith('|-')) { row = []; rows.push(row); cell = null; continue; }
    if (t.startsWith('!')) { if (!row) { row = []; rows.push(row); } pushCells(t.slice(1), true); continue; }
    if (t.startsWith('|')) { if (!row) { row = []; rows.push(row); } pushCells(t.slice(1), false); continue; }
    if (cell) cell.text += '\n' + line;
  }
  // Expand spans into a dense grid.
  const grid = [];
  const pending = []; // per column: { cell, left }
  for (const r of rows) {
    const out = [];
    let col = 0;
    const take = () => { while (pending[col] && pending[col].left > 0) { out[col] = pending[col].cell; pending[col].left--; col++; } };
    take();
    for (const c of r) {
      take();
      for (let k = 0; k < c.colspan; k++) {
        out[col] = c;
        if (c.rowspan > 1) pending[col] = { cell: c, left: c.rowspan - 1 };
        col++;
      }
    }
    // A short row still uses up the rowspans to its right.
    for (let c = col; c < pending.length; c++) if (pending[c] && pending[c].left > 0) { out[c] = pending[c].cell; pending[c].left--; }
    if (out.length) grid.push(Array.from({ length: out.length }, (_, i) => out[i] || { text: '', header: false, rowspan: 1, colspan: 1 }));
  }
  return grid;
}

// Wikitext -> plain text.
export function clean(s) {
  if (!s) return '';
  let t = stripRefs(s);
  t = t.replace(/\{\{\s*!\s*\}\}/g, '|');
  t = t.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  // Unwrap templates that carry visible text, drop the rest; innermost first.
  for (let guard = 0; guard < 20 && /\{\{/.test(t); guard++) {
    t = t.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => {
      const parts = inner.split('|');
      const name = parts[0].trim().toLowerCase();
      if (['nowrap', 'nobr', 'small', 'big', 'abbr', 'tooltip', 'sup', 'lang'].includes(name)) return parts[name === 'lang' ? 2 : 1] ?? '';
      if (name === 'convert') return parts[1] + ' ' + (parts[2] || '');
      return '';
    });
  }
  t = t.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  t = t.replace(/\[https?:\/\/[^\s\]]+\s*([^\]]*)\]/g, '$1');
  t = t.replace(/'{2,}/g, '');
  t = t.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
  t = t.replace(/&nbsp;|&#160;/g, ' ').replace(/&ndash;/g, '–').replace(/&amp;/g, '&');
  return t.replace(/\s+/g, ' ').trim();
}

// First wiki link target in a cell, e.g. "Circuit de la Sarthe".
export function firstLink(s) {
  const m = stripRefs(s || '').replace(/\{\{flagicon[^}]*\}\}/gi, '').match(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/);
  return m ? m[1].trim() : null;
}

export function flagCode(s) {
  const m = (s || '').match(/\{\{\s*flag(?:icon|country|deco)?\s*\|\s*([^}|]+)/i);
  return m ? m[1].trim() : null;
}

// Coordinates from {{location map~ ... lat= long= label=[[Target|Label]]}}, keyed by link target and label.
export function mapCoordinates(wt) {
  const out = {};
  for (const m of wt.matchAll(/\{\{\s*location map~([^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*)\}\}/gi)) {
    const body = m[1];
    const lat = body.match(/\|\s*lat\s*=\s*(-?[\d.]+)/), lon = body.match(/\|\s*long\s*=\s*(-?[\d.]+)/);
    if (!lat || !lon) continue;
    const link = body.match(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/);
    const coords = { lat: +lat[1], lon: +lon[1] };
    if (link) {
      out[link[1].trim().toLowerCase()] = coords;
      if (link[2]) out[clean(link[2]).toLowerCase()] = coords;
    }
  }
  return out;
}

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// "12–13 June", "January 30/31", "30 July – 1 August", "14 November 2026", "26-28 February".
// yearFor(month) gives the year when the text has none (cross-year seasons need it).
export function parseDateRange(text, yearFor) {
  if (!text) return null;
  const y = typeof yearFor === 'function' ? yearFor : () => yearFor;
  let t = clean(text).toLowerCase().replace(/[–—−]/g, '-').replace(/\s*\/\s*/g, '-').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t || /^(tba|tbc|tbd|cancel)/.test(t)) return null;
  const mon = '(' + Object.keys(MONTHS).join('|') + ')\\.?';
  const yr = '(?:\\s+(\\d{4}))?';
  const valid = (Y, M, D) => M && D >= 1 && D <= 31;
  let m;
  // 30 july - 1 august [2027]
  if ((m = t.match(new RegExp(`(\\d{1,2})\\s+${mon}${yr}\\s*-\\s*(\\d{1,2})\\s+${mon}${yr}`)))) {
    const m1 = MONTHS[m[2]], m2 = MONTHS[m[5]];
    const y2 = m[6] ? +m[6] : y(m2), y1 = m[3] ? +m[3] : (m1 > m2 ? y2 - 1 : y2);
    return { from: iso(y1, m1, +m[1]), to: iso(y2, m2, +m[4]) };
  }
  // 12-13 june [2027]
  if ((m = t.match(new RegExp(`(\\d{1,2})\\s*-\\s*(\\d{1,2})\\s+${mon}${yr}`)))) {
    const M = MONTHS[m[3]], Y = m[4] ? +m[4] : y(M);
    if (valid(Y, M, +m[1])) return { from: iso(Y, M, +m[1]), to: iso(Y, M, +m[2]) };
  }
  // july 30 - august 1
  if ((m = t.match(new RegExp(`${mon}\\s+(\\d{1,2})\\s*-\\s*${mon}\\s+(\\d{1,2})${yr}`)))) {
    const m1 = MONTHS[m[1]], m2 = MONTHS[m[3]], y2 = m[5] ? +m[5] : y(m2);
    return { from: iso(m1 > m2 ? y2 - 1 : y2, m1, +m[2]), to: iso(y2, m2, +m[4]) };
  }
  // january 30-31 [2027]
  if ((m = t.match(new RegExp(`${mon}\\s+(\\d{1,2})\\s*-\\s*(\\d{1,2})${yr}`)))) {
    const M = MONTHS[m[1]], Y = m[4] ? +m[4] : y(M);
    return { from: iso(Y, M, +m[2]), to: iso(Y, M, +m[3]) };
  }
  // 27 march [2027]
  if ((m = t.match(new RegExp(`(\\d{1,2})\\s+${mon}${yr}`)))) {
    const M = MONTHS[m[2]], Y = m[3] ? +m[3] : y(M);
    return { from: iso(Y, M, +m[1]), to: iso(Y, M, +m[1]) };
  }
  // march 20 [2027]
  if ((m = t.match(new RegExp(`${mon}\\s+(\\d{1,2})${yr}`)))) {
    const M = MONTHS[m[1]], Y = m[3] ? +m[3] : y(M);
    return { from: iso(Y, M, +m[2]), to: iso(Y, M, +m[2]) };
  }
  // 2027-03-27
  if ((m = t.match(/(\d{4})-(\d{2})-(\d{2})/))) return { from: m[0], to: m[0] };
  return null;
}

// Race length in hours from "6 Hours of Spa", "24 hours", "1 hour, 40 minutes", "Qatar 1812 km", "Bathurst 12 Hour".
export function parseHours(text) {
  const t = clean(text || '').toLowerCase();
  if (!t) return null;
  let m = t.match(/(\d+(?:[.,]\d+)?)\s*-?\s*(?:hours?|hrs?|h)\b(?:\s*,?\s*(\d+)\s*min)?/);
  if (m) return +m[1].replace(',', '.') + (m[2] ? +m[2] / 60 : 0);
  m = t.match(/(\d+)\s*-?\s*(?:minutes|mins?)\b/);
  if (m) return +m[1] / 60;
  m = t.match(/(\d{3,4})\s*(?:km|kilometres|kilometers)\b/);
  if (m) return Math.round(+m[1] / 180 * 2) / 2;
  m = t.match(/(\d{3,4})\s*(?:miles|mi)\b/);
  if (m) return Math.round(+m[1] * 1.609 / 180 * 2) / 2;
  if (/petit le mans/.test(t)) return 10;
  if (/lone star le mans/.test(t)) return 6;
  return null;
}
