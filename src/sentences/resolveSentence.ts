/*
 * Resolve the full printed sentence for a tapped word.
 * Page renderers give every word a `data-phrase` that is only its printed LINE
 * (or a text box fragment), so a wrapped sentence is cut mid-word and mid-sentence.
 * This reads the rendered words in reading order, joins wrapped lines of the same
 * column into one paragraph (undoing end-of-line hyphenation), splits the paragraph
 * into sentences and returns the sentence that holds the tapped word.
 */
export interface ResolvedSentence {sentence: string; paragraph: string; sentences: string[]; index: number; line: string; twin?: boolean;
 /** A short block of rows on one left edge with no stray punctuation is a printed table cell,
  * not a run of prose: a cell is one phrase, so a caller must not read it as a glue. */
 cell?: boolean}
interface Tok {el: HTMLElement; text: string; r: DOMRect; parent: Element | null; tap: boolean; box?: string; label?: boolean; kind?: string}
const HARD = '\u0001';
const ABBR = /(?:^|[\s(„"])(?:z|d|u|o|s|v|i|b|usw|bzw|ca|Nr|Dr|Hr|Fr|Tel|Str|Mio|Std|Min|vgl|ggf|evtl|inkl|etc|St|Prof|Abb|Bsp|Jh|geb|ev)\.$|^\s*[A-Za-z]\.$/;
const SKIP = 'button,select,option,input,textarea,.translation,.number,[aria-hidden="true"],.lnv-panelBox,.nkbListen,.meaningPopup,.nkAB,.naAB';
// A letterless node is admitted only when it punctuates rather than separates: bullets, bars,
// list markers and geometric glyphs glue cells together when they join a run.
const SEP = /[\u2022\u2023\u25aa\u25ab\u25a0\u25a1\u25b2\u25bc\u25ba\u25c4|*\u00b7&\u2500-\u257f]/;
const clean = (s: string) => s.replace(/[\u00ad\u200b\u2009]/g, '').replace(/\s+/g, ' ').trim();
// Compounds the page layout breaks across two lines without a hyphen (print boxes cut the word).
const FRAG: Record<string, string> = {Früh: 'stück', Schoko: 'lade', Sonnen: 'schein', Wochen: 'ende'};
const LABEL = /^(?:[a-z]|\d{1,2}[.)]?)\s+(?=[A-ZÄÖÜ„"])/;

function tokens(root: Element): Tok[] {
  const out: Tok[] = [];
  const dups: [HTMLElement, Tok][] = [];
  root.querySelectorAll<HTMLElement>('*').forEach(el => {
    const tap = el.classList.contains('tapWord');
    if (!tap) {
      if (el.children.length || el.closest('.tapWord') || el.closest(SKIP)) return;
      const t = el.textContent || '';
      // A leaf joins when it carries a number, or when it carries no letter in any script and
      // no separator glyph: the currency sign, the closing bracket and the marker glyphs sit in
      // bare nodes of their own and carry neither a digit nor a word.
      if (!/[0-9]/.test(t) && (/\p{L}/u.test(t) || SEP.test(t))) return;
    }
    const text = el.textContent || '';
    const r = el.getBoundingClientRect();
    if (!text.trim() || (!r.width && !r.height)) return;
    const tw = out.find(o => o.text.trim() === text.trim() && Math.abs(o.r.left - r.left) < 2 && Math.abs(o.r.top - r.top) < 2 && Math.abs(o.r.width - r.width) < 3);
    if (tw) { dups.push([el, tw]); return; } // the page carries the same word twice at one spot (overlay layers)
    // A phrase the page prints as its own mark button is a printed box of its own: the diary
    // sets six of them in two columns whose lines share rows, and no gap or gutter separates
    // the columns, so the box id is what keeps one column's phrase out of the other's.
    // A section banner and an exercise title are printed headings, not the first line of the
    // text under them: the box's own class says which, at every width.
    const heading = el.closest('.nkModule,.nkTitle');
    const kind = heading ? (/nkModule|nkTitle/.exec(heading.className) || [''])[0] : '';
    const mark = el.closest('.nkDiaryMark');
    out.push({el, text, r, parent: el.parentElement, tap, kind, box: mark ? (mark.getAttribute('data-native-field') || '') : undefined});
  });
  // Bare text nodes that sit beside other elements (a numeral between two spans, the euro sign
  // after a word) are never an element of their own, so the loop above cannot see them. Read
  // them as plain text tokens: they join the sentence and stay untappable.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const text = node.nodeValue || '';
    if (!/[0-9]/.test(text) && (/\p{L}/u.test(text) || SEP.test(text))) continue;
    const el = node.parentElement;
    if (!el || el.children.length === 0 || el.closest(SKIP) || el.closest('.tapWord')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    if (!text.trim() || (!r.width && !r.height)) continue;
    out.push({el, text, r, parent: el, tap: false, kind: ''});
  }
  (out as Tok[] & {dups?: [HTMLElement, Tok][]}).dups = dups;
  return out;
}

function splitSentences(text: string, lineStart: Set<number> = new Set()): [number, number][] {
  const spans: [number, number][] = [];
  let start = 0;
  const rx = /(?:[.!?…]+["“”)]*\s+(?=["„“(]?[A-ZÄÖÜ0-9])|\u0001)/g;
  for (let m = rx.exec(text); m; m = rx.exec(text)) {
    const end = m.index + m[0].length;
    if (m[0] !== HARD && ABBR.test(text.slice(start, m.index + m[0].trimEnd().length))) continue;
    // "Donnerstag, 21. Juni": a period straight after a digit is an ordinal, not a sentence
    // end, while the next word still sits on the same printed line. A line that ends after the
    // number ("Blumenstraße 12.") still splits.
    if (m[0] !== HARD && /[0-9]/.test(text[m.index - 1] || '') && !lineStart.has(m.index + m[0].length)) continue;
    spans.push([start, end]); start = end;
  }
  spans.push([start, text.length]);
  return spans;
}

const cyOf = (t: Tok) => t.r.top + t.r.height / 2;
interface Seg {toks: Tok[]; left: number; right: number; cy: number; h: number; box?: string; kind?: string}

/**
 * Column model. Words are placed by geometry only (DOM order is unreliable: one printed
 * line can live in several containers, side-by-side columns interleave).
 * 1. cluster words into visual lines, 2. cut each line into segments wherever a wide
 * horizontal gap separates columns or chat bubbles, 3. stack segments into blocks when
 * the next segment sits on the line right below and is left-aligned and overlapping.
 */
function blocks(toks: Tok[], gutters: [number, number][], headings = true): Tok[][] {
  const sorted = [...toks].sort((a, b) => cyOf(a) - cyOf(b) || a.r.left - b.r.left);
  const lines: Tok[][] = [];
  for (const t of sorted) {
    const cur = lines[lines.length - 1];
    if (cur) {
      const mean = cur.reduce((n, x) => n + cyOf(x), 0) / cur.length;
      const hAvg = cur.reduce((n, x) => n + x.r.height, 0) / cur.length;
      if (Math.abs(cyOf(t) - mean) < Math.max(2.5, 0.5 * Math.min(hAvg, t.r.height))) { cur.push(t); continue; }
    }
    lines.push([t]);
  }
  const segs: Seg[] = [];
  for (const line of lines) {
    line.sort((a, b) => a.r.left - b.r.left);
    let cur: Tok[] = [];
    let right = -Infinity;
    const flush = () => {
      if (!cur.length) return;
      segs.push({toks: cur, left: Math.min(...cur.map(x => x.r.left)), right: Math.max(...cur.map(x => x.r.right)), cy: cur.reduce((n, x) => n + cyOf(x), 0) / cur.length, h: Math.max(...cur.map(x => x.r.height), 4), box: cur[0].box, kind: cur[0].kind});
      cur = [];
    };
    for (const t of line) {
      const h = Math.max(t.r.height, cur.length ? cur[cur.length - 1].r.height : 0, 4);
      const wideGap = cur.length && t.r.left - right > Math.max(2.2 * h, 8);
      // A magazine column edge is not a wide word gap; it is the same gap in the same place on
      // consecutive lines. Split there, and leave every other line alone.
      const inGutter = cur.length && gutters.some(g => right < g[1] - 4 && t.r.left >= g[1] - 1);
      if (wideGap || inGutter) flush();
      cur.push(t);
      right = cur.length === 1 ? t.r.right : Math.max(right, t.r.right);
    }
    flush();
  }
  segs.sort((a, b) => a.cy - b.cy || a.left - b.left);
  const out: {segs: Seg[]; open: boolean}[] = [];
  for (const sg of segs) {
    let best: {segs: Seg[]; open: boolean} | null = null, bestScore = Infinity;
    for (const bl of out) {
      if (!bl.open) continue;
      const last = bl.segs[bl.segs.length - 1];
      const h = Math.max(sg.h, last.h);
      const dy = sg.cy - last.cy;
      if (dy <= h * 0.45 || dy > h * 3.0) continue;
      const first = bl.segs[0];
      // A wrapped line is not much shorter than the line below it; a short line (heading, label, list item) ends its block.
      if (sg.right > last.right + h * 6) continue;
      if (Math.abs(sg.left - first.left) > Math.max(h * 2.5, 10)) continue;
      // A heading without end punctuation followed by a longer, indented line is a new block, not a wrapped line.
      if (sg.left - first.left > h * 1.2 && sg.right > last.right + h && !/[.!?:]$/.test(last.toks[last.toks.length - 1].text.trim())) continue;
      // A printed heading never runs into the block above or below it: the section banner and
      // the exercise title are separate lines the reader taps separately.
      if (headings && (sg.kind || last.kind) && sg.kind !== last.kind) continue;
      // Two different printed mark boxes never run on into one sentence.
      if (sg.box !== undefined || last.box !== undefined) { if (sg.box !== last.box) continue; }
      // A one-letter or one-number label on a line of its own ("C" over the next ad) is print
      // furniture: it may sit in the same block, but it starts a new sentence, never the tail of
      // the line above it.
      if (sg.toks.length === 1 && /^[A-Za-z]$|^\d{1,2}[.)]?$/.test(clean(sg.toks[0].text))) sg.toks[0].label = true;
      if (Math.min(sg.right, last.right) - Math.max(sg.left, last.left) <= 0) continue;
      const score = dy + Math.abs(sg.left - first.left);
      if (score < bestScore) { best = bl; bestScore = score; }
    }
    if (best) { best.segs.push(sg); } else out.push({segs: [sg], open: true});
  }
  return out.map(bl => bl.segs.flatMap(sg => sg.toks));
}

/**
 * Column gutters. A page sets two columns apart by less than a wide word gap, so a single gap
 * cannot tell a column edge from a stretched space, and a short two-column box looks the same
 * on its own. A gutter is the same gap in the same place down the length of a block; anything
 * shorter keeps today's reading.
 */
function pageGutters(toks: Tok[]): [number, number][] {
  const lines: Tok[][] = [];
  for (const t of [...toks].sort((a, b) => cyOf(a) - cyOf(b) || a.r.left - b.r.left)) {
    const cur = lines[lines.length - 1];
    if (cur && Math.abs(cyOf(t) - cyOf(cur[0])) < Math.max(2.5, 0.5 * t.r.height)) cur.push(t);
    else lines.push([t]);
  }
  const byBand = new Map<number, {line: number; a: number; b: number}[]>();
  lines.forEach((line, i) => {
    const sorted = [...line].sort((a, b) => a.r.left - b.r.left);
    for (let k = 1; k < sorted.length; k++) {
      const a = sorted[k - 1].r.right, b = sorted[k].r.left;
      if (b - a < 6) continue;
      // Key on where the right-hand text starts: the column edge is the same x on every line,
      // while the left column's last word ends wherever it ends.
      const band = Math.round(b / 4) * 4;
      const arr = byBand.get(band) || [];
      arr.push({line: i, a, b});
      byBand.set(band, arr);
    }
  });
  const out: [number, number][] = [];
  for (const [, hits] of byBand) {
    const rows = [...new Set(hits.map(h => h.line))].sort((a, b) => a - b);
    let start = 0;
    for (let i = 1; i <= rows.length; i++) {
      // Two columns put one line between each pair at the same x, so a run of three printed
      // lines may skip one index.
      if (i < rows.length && rows[i] - rows[i - 1] <= 2) continue;
      const runRows = rows.slice(start, i);
      start = i;
      const runHits = hits.filter(h => h.line >= runRows[0] && h.line <= runRows[runRows.length - 1]);
      // A column edge is a left edge that holds still while the other column's words end
      // wherever they end. Where the right-hand text starts within 4px on every row of the
      // run, three printed rows are enough: a short two-column box is only three to five lines
      // tall and never reaches six. A drifting edge still needs six.
      const spread = Math.max(...runHits.map(h => h.b)) - Math.min(...runHits.map(h => h.b));
      // A gutter runs the height of the box it separates, so the edge has to be there on nearly
      // every row that has text on its left, not just on a few rows that happen to line up.
      const bMin = Math.min(...runHits.map(h => h.b));
      const cyLo = Math.min(...runRows.map(r => lines[r][0] ? cyOf(lines[r][0]) : 0));
      const cyHi = Math.max(...runRows.map(r => lines[r][0] ? cyOf(lines[r][0]) : 0));
      const leftRows = lines.filter((line) => {
        const cy = line.length ? cyOf(line[0]) : 0;
        return cy >= cyLo - 1 && cy <= cyHi + 1 && line.some(t => t.r.right < bMin - 2);
      }).length;
      const fullHeight = leftRows > 0 && runRows.length >= Math.max(3, Math.ceil(leftRows * 0.8));
      if (runRows.length >= 6 || (fullHeight && spread <= 4)) {
        out.push([Math.min(...runHits.map(h => h.a)), Math.max(...runHits.map(h => h.b))]);
      }
    }
  }
  return out;
}

/** Every tapWord under `root` mapped to its full sentence. One pass per page. */
export function resolveAll(root: Element): Map<HTMLElement, ResolvedSentence> {
  const tk = tokens(root);
  // A page that draws its words twice (a ghost overlay layer) pairs the copies by geometry, and
  // splitting a heading there pairs them wrongly, so those pages keep the old reading.
  const headings = !root.querySelector('.nkbGhost');
  const runs = blocks(tk, pageGutters(tk), headings);
  const result = new Map<HTMLElement, ResolvedSentence>();
  for (const run of runs) {
    const toks = run;
    const i = 0, j = run.length - 1;
    // assemble run i..j
    let text = '';
    const pos: [number, number, Tok][] = [];
    const lineOf = new Map<Tok, number>();
    let lineNo = 0; const twinAt: number[] = []; const lineStart = new Set<number>();
    for (let k = i; k <= j; k++) {
      const t = clean(toks[k].text);
      if (!t) continue;
      // Print markup can draw a word or a separator twice with a few pixels of offset: the copy adds no text.
      const pe = pos[pos.length - 1];
      if (pe && clean(pe[2].text).replace(/[!?.,:;]+$/, '') === t.replace(/[!?.,:;]+$/, '')) {
        const pr = pe[2].r, cr = toks[k].r;
        if (Math.abs(pr.left - cr.left) < Math.max(8, pr.width * 0.8) && Math.abs((pr.top + pr.height / 2) - (cr.top + cr.height / 2)) < 8 && Math.abs(pr.height - cr.height) < 5) { pos.push([pe[0], pe[1], toks[k]]); lineOf.set(toks[k], lineNo); twinAt.push(pe[0]); continue; }
      }
      // Cross-reference labels ("KB 6c", "AB 12a") are print metadata, not sentence text.
      // «AB 7» / «KB 6c» are lesson cross-references, print metadata, not prose. The label and its
      // number can arrive as two tokens, so the number that follows a bare label is swallowed too.
      if (/^(KB|AB)(\s*\d{1,2}[a-z]?)?$/.test(t)) { if (text && !text.endsWith(HARD)) text += HARD; if (/^(KB|AB)$/.test(t) && toks[k+1] && /^\d{1,2}[a-z]?$/.test(clean(toks[k+1].text))) k++; continue; }
      // A 1-2 digit number at the head of a printed line, or right after a one-letter label
      // ("B   1   Petra geht ..."), is an exercise item number: it shapes the block but is print
      // furniture, so the sentence skips it. Numbers inside a sentence ("1 Kind") stay.
      {
        const atLineStart = k === i || Math.abs((toks[k].r.top + toks[k].r.height / 2) - (toks[k - 1].r.top + toks[k - 1].r.height / 2)) > Math.max(toks[k].r.height, 8) * 0.45;
        const before = atLineStart ? null : toks[k - 1];
        const nx = toks[k + 1];
        const sameLine = !!nx && Math.abs((nx.r.top + nx.r.height / 2) - (toks[k].r.top + toks[k].r.height / 2)) < Math.max(nx.r.height, 8) * 0.45;
        const head = !before || /^[A-Ea-e]$/.test(clean(before.text));
        if (/^\d{1,2}$/.test(t) && head && sameLine && /^[A-ZÄÖÜ„"]/.test(clean(nx.text))) continue;
      }
      if (toks[k].label && text && !text.endsWith(HARD)) text += HARD;
      const prev = k > i ? toks[k - 1] : null;
      const newLine = !!prev && (toks[k].r.top + toks[k].r.height / 2) - (prev.r.top + prev.r.height / 2) > Math.max(prev.r.height, 8) * 0.45;
      const fragKey = Object.keys(FRAG).find(fk => text.endsWith(fk) && !/[A-Za-zÄÖÜäöüß]$/.test(text.slice(0, text.length - fk.length)));
      if (prev && newLine && fragKey && (t.startsWith(FRAG[fragKey]) || FRAG[fragKey].startsWith(t))) { /* join: Früh + stück */ }
      else if (prev && newLine && /[A-Za-zÄÖÜäöüß]-$/.test(text) && /^[a-zäöüß]/.test(t) && !/^(und|oder|bzw)\b/.test(t)) text = text.slice(0, -1); // Sekre- + tärin
      else if (text) {
        const ends = /[.!?…]["“”)]*$/.test(text) && !ABBR.test(text);
        const label = newLine && /^(?:[a-z]|\d{1,2}[.)]?)$/.test(t) && !!toks[k + 1] && /^[A-ZÄÖÜ„"]/.test(clean(toks[k + 1].text));
        text += newLine && (ends || label) ? HARD : ' ';
      }
      if (newLine) { lineNo++; lineStart.add(text.length); }
      lineOf.set(toks[k], lineNo);
      const s = text.length; text += t; pos.push([s, text.length, toks[k]]);
    }
    const spans = splitSentences(text, lineStart);
    // Is this block a printed table cell? A few short rows on one left edge, no sentence end,
    // and no punctuation left dangling between words (which is what a bad merge looks like).
    let cell = false;
    {
      const rows = new Map<number, Tok>();
      for (const tk2 of toks) { const ln = lineOf.get(tk2); if (ln !== undefined && !rows.has(ln)) rows.set(ln, tk2); }
      const firsts = [...rows.values()];
      const flat = clean(text);
      cell = firsts.length > 1 && firsts.length <= 6 && flat.split(/\s+/).length <= 14
        && firsts.every(t2 => Math.abs(t2.r.left - firsts[0].r.left) < 2.5)
        && !/\s[!?:;,.]\s/.test(flat)
        && !/[.!?…]["“”)]*$/.test(flat);
    }
    const sentences = spans.map(([s, e]) => text.slice(s, e).replace(/\u0001/g, ' ').trim().replace(LABEL, ''));
    const paragraph = text.replace(/\u0001/g, ' ');
    for (const [s, , tok] of pos) {
      if (!tok.tap) continue;
      let index = spans.findIndex(([a, b]) => s >= a && s < b);
      if (index < 0) index = 0;
      const w = clean(tok.text).replace(/-$/, '');
      const ln = lineOf.get(tok);
      const lt = pos.filter(([, , o]) => lineOf.get(o) === ln).map(([a, b, o]) => ({o, t: text.slice(a, b), a})).filter((x, q, arr) => q === 0 || x.a !== arr[q - 1].a);
      let from = 0, to = lt.length;
      const me = lt.findIndex(x => x.o === tok);
      // Punctuation-less print lines: a capitalised question word or "Verb Sie" after a word starts a new sentence.
      if (me >= 0) {
        const starts = lt.map((x, q) => q > 0 && (/[.!?…]["“”)]*$/.test(lt[q - 1].t) ? !ABBR.test(lt[q - 1].t) && /^[A-ZÄÖÜ0-9„"(]/.test(x.t) : (!/[,:;\-–]$/.test(lt[q - 1].t) && !/^(und|oder|aber|dann|bitte|wenn|ob|dass|Sie|ich|du|er|sie|wir|ihr|mit|zu|von|für|auf|in|an|bei)$/i.test(lt[q - 1].t) && (/^(Was|Wer|Wie|Wo|Woher|Wohin|Warum|Wann|Welche[rnms]?|Wieviel|Wie viele)$/.test(x.t) || (/^[A-ZÄÖÜ][a-zäöüß]+en$/.test(x.t) && lt[q + 1]?.t === 'Sie')))));
        for (let q = me; q >= 0; q--) if (starts[q]) { from = q; break; }
        for (let q = me + 1; q < lt.length; q++) if (starts[q]) { to = q; break; }
      }
      let line = clean(lt.slice(from, to).map(x => x.t).join(' '));
      const fk = Object.keys(FRAG).find(f => line.endsWith(f));
      if (fk) {
        const nx = pos.find(([, , o]) => lineOf.get(o) === (ln ?? -1) + 1);
        const nt = nx && clean(nx[2].text);
        if (nt && (nt.startsWith(FRAG[fk]) || FRAG[fk].startsWith(nt))) line += nt;
      }
      if (sentences[index] && (!w || sentences[index].includes(w))) result.set(tok.el, {sentence: sentences[index], paragraph, sentences, index, line, cell, twin: twinAt.some(q => spans[index] && q >= spans[index][0] && q < spans[index][1])});
    }
  }
  for (const [el, tw] of (tk as Tok[] & {dups?: [HTMLElement, Tok][]}).dups ?? []) { const rs = result.get(tw.el); if (rs && !result.has(el)) result.set(el, rs); }
  return result;
}

export function resolveSentence(word: HTMLElement, root: Element | null = word.closest('[data-page],#pageStage,.page')): ResolvedSentence | null {
  return root ? resolveAll(root).get(word) ?? null : null;
}
