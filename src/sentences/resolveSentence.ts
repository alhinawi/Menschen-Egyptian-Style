/*
 * Resolve the full printed sentence for a tapped word.
 * Page renderers give every word a `data-phrase` that is only its printed LINE
 * (or a text box fragment), so a wrapped sentence is cut mid-word and mid-sentence.
 * This reads the rendered words in reading order, joins wrapped lines of the same
 * column into one paragraph (undoing end-of-line hyphenation), splits the paragraph
 * into sentences and returns the sentence that holds the tapped word.
 */
export interface ResolvedSentence {sentence: string; paragraph: string; sentences: string[]; index: number; line: string; twin?: boolean;
 /** Provenance, so a caller can tell a wrap from a glue without guessing from strings.
  * startRow is the printed row the sentence begins on, lineRow the row the tapped line sits on,
  * and prevRowEnds says the row above that line finishes a sentence of its own. */
 startRow?: number; lineRow?: number; prevRowEnds?: boolean}
interface Tok {el: HTMLElement; text: string; r: DOMRect; parent: Element | null; tap: boolean; ctl?: boolean}
const HARD = '\u0001';
const ABBR = /(?:^|[\s(„"])(?:z|d|u|o|s|v|i|b|usw|bzw|ca|Nr|Dr|Hr|Fr|Tel|Str|Mio|Std|Min|vgl|ggf|evtl|inkl|etc|St|Prof|Abb|Bsp|Jh|geb|ev)\.$|^\s*[A-Za-z]\.$/;
const SKIP = 'button,select,option,input,textarea,.translation,.number,[aria-hidden="true"],.lnv-panelBox,.nkbListen,.meaningPopup,.nkAB,.naAB';
// A letterless node is admitted only when it punctuates rather than separates: bullets, bars,
// asterisks, list markers and geometric glyphs glue cells together when they join a run.
const SEP = /[\u2022\u2023\u25aa\u25ab\u25a0\u25a1\u25b2\u25bc\u25ba\u25c4|*\u2460-\u2473\u00b7&\u2500-\u257f]/;
const clean = (s: string) => s.replace(/[\u00ad\u200b\u2009]/g, '').replace(/\s+/g, ' ').trim();
// Compounds the page layout breaks across two lines without a hyphen (print boxes cut the word).
const FRAG: Record<string, string> = {Früh: 'stück', Schoko: 'lade', Sonnen: 'schein', Wochen: 'ende'};
const LABEL = /^(?:[a-z]|\d{1,2}[.)]?)\s+(?=[A-ZÄÖÜ„"])/;

function tokens(root: Element, numerals = true): Tok[] {
  const out: Tok[] = [];
  const dups: [HTMLElement, Tok][] = [];
  root.querySelectorAll<HTMLElement>('*').forEach(el => {
    const tap = el.classList.contains('tapWord');
    if (!tap) {
      if (el.children.length || el.closest('.tapWord') || el.closest(SKIP)) return;
      const t = el.textContent || '';
      // A leaf joins when it carries a number, or when it carries no letter in any script
      // and no separator glyph:
      // the currency sign, the closing bracket and the marker glyphs sit in bare nodes of
      // their own and carry neither a digit nor a word. Strictly wider than the old
      // punctuation-only list, so nothing that joined before stops joining.
      if (!/[0-9]/.test(t) && (/\p{L}/u.test(t) || SEP.test(t))) return;
    }
    const text = el.textContent || '';
    const r = el.getBoundingClientRect();
    if (!text.trim() || (!r.width && !r.height)) return;
    const tw = out.find(o => o.text.trim() === text.trim() && Math.abs(o.r.left - r.left) < 2 && Math.abs(o.r.top - r.top) < 2 && Math.abs(o.r.width - r.width) < 3);
    if (tw) { dups.push([el, tw]); return; } // the page carries the same word twice at one spot (overlay layers)
    out.push({el, text, r, parent: el.parentElement, tap});
  });
  if (numerals) {
    // Bare text nodes that sit beside other elements (a numeral between two spans)
    // are never an element of their own, so the loop above cannot see them. Read
    // them as plain text tokens: they join the sentence and stay untappable.
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const text = node.nodeValue || '';
      // Same rule as the element filter above: a number, or no letter at all.
      if (!/[0-9]/.test(text) && (/\p{L}/u.test(text) || SEP.test(text))) continue;
      const el = node.parentElement;
      if (!el || el.children.length === 0 || el.closest(SKIP) || el.closest('.tapWord')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (!text.trim() || (!r.width && !r.height)) continue;
      // Two numeral nodes drawn side by side are one number ("1" + "50" = 150).
      const prev = out[out.length - 1];
      if (prev && !prev.tap && /^[0-9]/.test(prev.text.trim()) && /^[0-9]/.test(text.trim()) && Math.abs(prev.r.right - r.left) <= 2 && Math.abs((prev.r.top + prev.r.height / 2) - (r.top + r.height / 2)) < 4) {
        prev.text = prev.text.trimEnd() + text.trimStart();
        prev.r = {left: prev.r.left, right: r.right, top: Math.min(prev.r.top, r.top), bottom: Math.max(prev.r.bottom, r.bottom), width: r.right - prev.r.left, height: Math.max(prev.r.height, r.height)} as DOMRect;
        continue;
      }
      out.push({el, text, r, parent: el, tap: false});
    }
  }
  // A small number alone in the gutter is a printed line number. Drop it here, not
  // in the text: left in place it bridges the two columns of a magazine page.
  const heights = out.filter(o => o.tap).map(o => o.r.height).sort((a, b) => a - b);
  const body = heights.length ? heights[Math.floor(heights.length / 2)] : 0;
  const kept = body > 0 ? out.filter(o => o.tap || !/^[0-9]{1,2}$/.test(o.text.trim()) || o.r.height >= body * 0.75) : out;
  (kept as Tok[] & {dups?: [HTMLElement, Tok][]}).dups = dups;
  // A select or input inside a printed row is unreadable text, so the row ends at the control
  // instead of running on into the row below: "Er hat [select] Geld als ich." must not join the
  // sentence printed underneath it.
  {
    // Geometry decides, not ancestry: a control ends a printed row only when it is DRAWN
    // between the two tokens, inside the same line's box. Ancestry cannot tell a select
    // printed between two words from one that merely shares an ancestor with them (a form
    // wrapped around a whole page, a panel around a column), and that false positive cut
    // sentences in half. Two tokens that share a row band with a control's centre between
    // their edges are a row the control interrupts; anything else is not.
    const ctrls = [...root.querySelectorAll('select,input,textarea')]
      .map(c => c.getBoundingClientRect())
      .filter(r => r.width || r.height);
    if (ctrls.length) for (let q = 1; q < kept.length; q++) {
      const a = kept[q - 1].r, b = kept[q].r;
      const cyA = a.top + a.height / 2, cyB = b.top + b.height / 2;
      const band = Math.max(a.height, b.height);
      if (!band) continue;
      const sameRow = Math.abs(cyA - cyB) <= band * 0.75;
      const top = Math.min(a.top, b.top) - band * 0.5, bottom = Math.max(a.bottom, b.bottom) + band * 0.5;
      const hit = ctrls.some(r => {
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        // Two tokens on one printed row: the control has to be drawn between their edges.
        if (sameRow) return cy > top && cy < bottom && cx > a.right - 1 && cx < b.left + 1;
        // Two tokens on different rows: a control drawn on the upper token's own row, past its
        // right edge, ends that row. That is the input at the end of a printed line, which the
        // page-46 fill-ins are, and the row below must not run on into the sentence.
        return Math.abs(cy - cyA) <= band * 0.6 && cx >= a.right - 1;
      });
      if (hit) kept[q].ctl = true;
    }
  }
  return kept;
}

function splitSentences(text: string, lineStart: Set<number> = new Set()): [number, number][] {
  const spans: [number, number][] = [];
  let start = 0;
  const rx = /(?:[.!?…]+["“”)]*\s+(?=["„“(]?[A-ZÄÖÜ0-9])|\u0001)/g;
  for (let m = rx.exec(text); m; m = rx.exec(text)) {
    const end = m.index + m[0].length;
    if (m[0] !== HARD && ABBR.test(text.slice(start, m.index + m[0].trimEnd().length))) continue;
    // "im 18. Jahrhundert": a period straight after a digit is an ordinal, not a
    // sentence end, when the next word sits on the same printed line. A line that
    // ends after the number ("Blumenstraße 12.") still splits.
    if (m[0] !== HARD && /[0-9]/.test(text[m.index - 1] || '') && !lineStart.has(m.index + m[0].length)) continue;
    spans.push([start, end]); start = end;
  }
  spans.push([start, text.length]);
  return spans;
}

const cyOf = (t: Tok) => t.r.top + t.r.height / 2;
interface Seg {toks: Tok[]; left: number; right: number; cy: number; h: number}

/**
 * Column model. Words are placed by geometry only (DOM order is unreliable: one printed
 * line can live in several containers, side-by-side columns interleave).
 * 1. cluster words into visual lines, 2. cut each line into segments wherever a wide
 * horizontal gap separates columns or chat bubbles, 3. stack segments into blocks when
 * the next segment sits on the line right below and is left-aligned and overlapping.
 */
function blocks(toks: Tok[], gutters: [number, number][]): Tok[][] {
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
      segs.push({toks: cur, left: Math.min(...cur.map(x => x.r.left)), right: Math.max(...cur.map(x => x.r.right)), cy: cur.reduce((n, x) => n + cyOf(x), 0) / cur.length, h: Math.max(...cur.map(x => x.r.height), 4)});
      cur = [];
    };
    for (const t of line) {
      const h = Math.max(t.r.height, cur.length ? cur[cur.length - 1].r.height : 0, 4);
      const wideGap = cur.length && t.r.left - right > Math.max(2.2 * h, 8);
      // A magazine column edge is not a wide word gap; it is the same gap in the same
      // place on consecutive lines. Split there, and leave every other line alone.
      const inGutter = cur.length && gutters.some(g => right < g[1] - 4 && t.r.left >= g[1] - 1);
      if (wideGap || inGutter) flush();
      cur.push(t);
      right = cur.length === 1 ? t.r.right : Math.max(right, t.r.right);
    }
    flush();
  }
  segs.sort((a, b) => a.cy - b.cy || a.left - b.left);
  // A printed table puts its cells on column edges that repeat down the page, and the
  // cell under a cell is the next row, not the rest of the same sentence. A column edge
  // is a left edge shared by three or more rows that each carry another cell beside it.
  // A cell that wraps is different: its first line runs to the column's right edge, so
  // only a cell that stops short of that edge ends its row.
  // A heading is set larger than the body and stands on its own line: it is not the
  // first line of the paragraph under it.
  const th = toks.filter(t => t.tap).map(t => t.r.height).sort((a, b) => a - b);
  const body = th.length ? th[Math.floor(th.length / 2)] : 0;
  const out: {segs: Seg[]; open: boolean}[] = [];
  for (const sg of segs) {
    let best: {segs: Seg[]; open: boolean} | null = null, bestScore = Infinity;
    for (const bl of out) {
      if (!bl.open) continue;
      const last = bl.segs[bl.segs.length - 1];
      if (body > 0 && (sg.h > body * 1.25 || last.h > body * 1.25)) continue;
      const h = Math.max(sg.h, last.h);
      const dy = sg.cy - last.cy;
      if (dy <= h * 0.45 || dy > h * 3.0) continue;
      const first = bl.segs[0];
      // A wrapped line is not much shorter than the line below it; a short line (heading, label, list item) ends its block.
      if (sg.right > last.right + h * 6) continue;
      if (Math.abs(sg.left - first.left) > Math.max(h * 2.5, 10)) continue;
      // A heading without end punctuation followed by a longer, indented line is a new block, not a wrapped line.
      if (sg.left - first.left > h * 1.2 && sg.right > last.right + h && !/[.!?:]$/.test(last.toks[last.toks.length - 1].text.trim())) continue;
      if (Math.min(sg.right, last.right) - Math.max(sg.left, last.left) <= 0) continue;
      const score = dy + Math.abs(sg.left - first.left);
      if (score < bestScore) { best = bl; bestScore = score; }
    }
    if (best) { best.segs.push(sg); } else out.push({segs: [sg], open: true});
  }
  return out.map(bl => bl.segs.flatMap(sg => sg.toks));
}

/**
 * Column gutters. A page sets two columns apart by less than a wide word gap, so a
 * single gap cannot tell a column edge from a stretched space, and a short two-column
 * box looks the same on its own. A gutter is the same gap in the same place down the
 * length of a block; anything shorter keeps today's reading.
 */
function pageGutters(toks: Tok[]): [number, number][] {
  const lines: Tok[][] = [];
  for (const t of [...toks].sort((a, b) => cyOf(a) - cyOf(b) || a.r.left - b.r.left)) {
    const cur = lines[lines.length - 1];
    if (cur && Math.abs(cyOf(t) - cyOf(cur[0])) < Math.max(2.5, 0.5 * t.r.height)) cur.push(t);
    else lines.push([t]);
  }
  const byBand = new Map<number, { line: number; a: number; b: number }[]>();
  lines.forEach((line, i) => {
    const sorted = [...line].sort((a, b) => a.r.left - b.r.left);
    for (let k = 1; k < sorted.length; k++) {
      const a = sorted[k - 1].r.right, b = sorted[k].r.left;
      if (b - a < 6) continue;
      // Key on where the right-hand text starts: the column edge is the same x on
      // every line, while the left column's last word ends wherever it ends.
      const band = Math.round(b / 4) * 4;
      const arr = byBand.get(band) || [];
      arr.push({ line: i, a, b });
      byBand.set(band, arr);
    }
  });
  const out: [number, number][] = [];
  for (const [, hits] of byBand) {
    const rows = [...new Set(hits.map(h => h.line))].sort((a, b) => a - b);
    let start = 0;
    for (let i = 1; i <= rows.length; i++) {
      // Two columns put one line between each pair at the same x, so a run of three
      // printed lines may skip one index.
      if (i < rows.length && rows[i] - rows[i - 1] <= 2) continue;
      const runRows = rows.slice(start, i);
      start = i;
      const runHits = hits.filter(h => h.line >= runRows[0] && h.line <= runRows[runRows.length - 1]);
      // A column edge is a left edge that holds still while the other column's words end
      // wherever they end. Where the right-hand text starts within 4px on every row of the
      // run, three printed rows are enough: a short two-column box is only three to five
      // lines tall and never reaches six. A drifting edge still needs six.
      const spread = Math.max(...runHits.map(h => h.b)) - Math.min(...runHits.map(h => h.b));
      // A gutter runs the height of the box it separates, so the edge has to be there on
      // nearly every row that has text on its left, not just on a few rows that happen to
      // line up (a vocabulary table has three such rows and no column edge).
      const bMin = Math.min(...runHits.map(h => h.b));
      const cyLo = Math.min(...runRows.map(r => lines[r][0] ? cyOf(lines[r][0]) : 0));
      const cyHi = Math.max(...runRows.map(r => lines[r][0] ? cyOf(lines[r][0]) : 0));
      const leftRows = lines.filter((line, i) => {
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
function resolveCore(root: Element, numerals: boolean): Map<HTMLElement, ResolvedSentence> {
  const tk = tokens(root, numerals);
  const tapLefts = tk.filter((t: any) => t.tap).map((t: any) => t.r.left).sort((a: number, b: number) => a - b);
  const colLeft = tapLefts.length ? tapLefts[Math.floor(tapLefts.length * 0.3)] : 0;
  const runs = blocks(tk, pageGutters(tk));
  const result = new Map<HTMLElement, ResolvedSentence>();
  for (const run of runs) {
    const toks = run;
    const i = 0, j = run.length - 1;
    // assemble run i..j
    let text = '';
    const pos: [number, number, Tok][] = [];
    const lineOf = new Map<Tok, number>();

    const rowLast = new Map<number, string>();
    let lineNo = 0; const twinAt: number[] = [];
    const lineStart = new Set<number>();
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
      // A number drawn left of the text column is an exercise item number, not
      // sentence text: the book prints "1    50 Meter geradeaus" as item 1 of a list.
      {
        const lead = k === i || (toks[k - 1] && Math.abs((toks[k].r.top + toks[k].r.height / 2) - (toks[k - 1].r.top + toks[k - 1].r.height / 2)) > Math.max(toks[k].r.height, 8) * 0.45);
        const nx = toks[k + 1];
        const sameLine = !!nx && Math.abs((nx.r.top + nx.r.height / 2) - (toks[k].r.top + toks[k].r.height / 2)) < Math.max(nx.r.height, 8) * 0.45;
        // Set in the label style: smaller or larger than the line it introduces.
        const styled = !!nx && sameLine && Math.abs(toks[k].r.height - nx.r.height) > 0.4;
        // Skip it without breaking the line: the sentence continues as if the item number were not there.
        if (/^\d{1,2}$/.test(t) && lead && styled && toks[k].r.right < colLeft + 2) { continue; }
      }
      const prev = k > i ? toks[k - 1] : null;
      const newLine = !!prev && (toks[k].r.top + toks[k].r.height / 2) - (prev.r.top + prev.r.height / 2) > Math.max(prev.r.height, 8) * 0.45;
      const fragKey = Object.keys(FRAG).find(fk => text.endsWith(fk) && !/[A-Za-zÄÖÜäöüß]$/.test(text.slice(0, text.length - fk.length)));
      if (prev && newLine && fragKey && (t.startsWith(FRAG[fragKey]) || FRAG[fragKey].startsWith(t))) { /* join: Früh + stück */ }
      else if (prev && newLine && /[A-Za-zÄÖÜäöüß]-$/.test(text) && /^[a-zäöüß]/.test(t) && !/^(und|oder|bzw)\b/.test(t)) text = text.slice(0, -1); // Sekre- + tärin
      else if (toks[k].ctl) { if (text) text += HARD; }
      else if (text) {
        const ends = /[.!?…]["“”)]*$/.test(text) && !ABBR.test(text);
        const label = newLine && /^(?:[a-z]|\d{1,2}[.)]?)$/.test(t) && !!toks[k + 1] && /^[A-ZÄÖÜ„"]/.test(clean(toks[k + 1].text));
        text += newLine && (ends || label) ? HARD : ' ';
      }
      if (newLine) lineNo++;
      lineOf.set(toks[k], lineNo);
      rowLast.set(lineNo, t);
      if (newLine) lineStart.add(text.length);
      const s = text.length; text += t; pos.push([s, text.length, toks[k]]);
    }
    const spans = splitSentences(text, lineStart);
    const spanRow = new Map<number, number>();
    for (const [ps, , ptok] of pos) {
      const prow = lineOf.get(ptok);
      if (prow === undefined) continue;
      let pidx = spans.findIndex(([a, b]) => ps >= a && ps < b);
      if (pidx < 0) pidx = 0;
      const cur = spanRow.get(pidx);
      if (cur === undefined || prow < cur) spanRow.set(pidx, prow);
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
      if (sentences[index] && (!w || sentences[index].includes(w))) result.set(tok.el, {sentence: sentences[index], paragraph, sentences, index, line,
        startRow: spanRow.get(index), lineRow: ln, prevRowEnds: /[.!?…]["“”)]*$/.test(rowLast.get((ln ?? 0) - 1) || ''),
        twin: twinAt.some(q => spans[index] && q >= spans[index][0] && q < spans[index][1])});
    }
  }
  for (const [el, tw] of (tk as Tok[] & {dups?: [HTMLElement, Tok][]}).dups ?? []) { const rs = result.get(tw.el); if (rs && !result.has(el)) result.set(el, rs); }
  return result;
}

/** Every tapWord under `root` mapped to its full sentence. One pass per page. */
export function resolveAll(root: Element): Map<HTMLElement, ResolvedSentence> {
  return resolveCore(root, true);
}

export function resolveSentence(word: HTMLElement, root: Element | null = word.closest('[data-page],#pageStage,.page')): ResolvedSentence | null {
  return root ? resolveAll(root).get(word) ?? null : null;
}
