/*
 * Resolve the full printed sentence for a tapped word.
 * Page renderers give every word a `data-phrase` that is only its printed LINE
 * (or a text box fragment), so a wrapped sentence is cut mid-word and mid-sentence.
 * This reads the rendered words in reading order, joins wrapped lines of the same
 * column into one paragraph (undoing end-of-line hyphenation), splits the paragraph
 * into sentences and returns the sentence that holds the tapped word.
 */
export interface ResolvedSentence {sentence: string; paragraph: string; sentences: string[]; index: number; line: string; twin?: boolean}
interface Tok {el: HTMLElement; text: string; r: DOMRect; parent: Element | null; tap: boolean}
const HARD = '\u0001';
const ABBR = /(?:^|[\s(„"])(?:z|d|u|o|s|v|i|b|usw|bzw|ca|Nr|Dr|Hr|Fr|Tel|Str|Mio|Std|Min|vgl|ggf|evtl|inkl|etc|St|Prof|Abb|Bsp|Jh|geb|ev)\.$|^\s*[A-Za-z]\.$/;
const SKIP = 'button,select,option,input,textarea,.translation,.number,[aria-hidden="true"],.lnv-panelBox,.nkbListen,.meaningPopup,.nkAB,.naAB';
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
      if (!/[0-9]/.test(t) && !/^[\s|–—,.;:!?„“”"()/-]+$/.test(t)) return; // only numbers and punctuation join in
    }
    const text = el.textContent || '';
    const r = el.getBoundingClientRect();
    if (!text.trim() || (!r.width && !r.height)) return;
    const tw = out.find(o => o.text.trim() === text.trim() && Math.abs(o.r.left - r.left) < 2 && Math.abs(o.r.top - r.top) < 2 && Math.abs(o.r.width - r.width) < 3);
    if (tw) { dups.push([el, tw]); return; } // the page carries the same word twice at one spot (overlay layers)
    out.push({el, text, r, parent: el.parentElement, tap});
  });
  (out as Tok[] & {dups?: [HTMLElement, Tok][]}).dups = dups;
  return out;
}

function splitSentences(text: string): [number, number][] {
  const spans: [number, number][] = [];
  let start = 0;
  const rx = /(?:[.!?…]+["“”)]*\s+(?=["„“(]?[A-ZÄÖÜ0-9])|\u0001)/g;
  for (let m = rx.exec(text); m; m = rx.exec(text)) {
    const end = m.index + m[0].length;
    if (m[0] !== HARD && ABBR.test(text.slice(start, m.index + m[0].trimEnd().length))) continue;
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
function blocks(toks: Tok[]): Tok[][] {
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
      if (cur.length && t.r.left - right > Math.max(2.2 * h, 8)) flush();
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
      if (Math.min(sg.right, last.right) - Math.max(sg.left, last.left) <= 0) continue;
      const score = dy + Math.abs(sg.left - first.left);
      if (score < bestScore) { best = bl; bestScore = score; }
    }
    if (best) { best.segs.push(sg); } else out.push({segs: [sg], open: true});
  }
  return out.map(bl => bl.segs.flatMap(sg => sg.toks));
}

/** Every tapWord under `root` mapped to its full sentence. One pass per page. */
export function resolveAll(root: Element): Map<HTMLElement, ResolvedSentence> {
  const tk = tokens(root);
  const runs = blocks(tk);
  const result = new Map<HTMLElement, ResolvedSentence>();
  for (const run of runs) {
    const toks = run;
    const i = 0, j = run.length - 1;
    // assemble run i..j
    let text = '';
    const pos: [number, number, Tok][] = [];
    const lineOf = new Map<Tok, number>();
    let lineNo = 0; const twinAt: number[] = [];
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
      if (newLine) lineNo++;
      lineOf.set(toks[k], lineNo);
      const s = text.length; text += t; pos.push([s, text.length, toks[k]]);
    }
    const spans = splitSentences(text);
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
      if (sentences[index] && (!w || sentences[index].includes(w))) result.set(tok.el, {sentence: sentences[index], paragraph, sentences, index, line, twin: twinAt.some(q => spans[index] && q >= spans[index][0] && q < spans[index][1])});
    }
  }
  for (const [el, tw] of (tk as Tok[] & {dups?: [HTMLElement, Tok][]}).dups ?? []) { const rs = result.get(tw.el); if (rs && !result.has(el)) result.set(el, rs); }
  return result;
}

export function resolveSentence(word: HTMLElement, root: Element | null = word.closest('[data-page],#pageStage,.page')): ResolvedSentence | null {
  return root ? resolveAll(root).get(word) ?? null : null;
}
