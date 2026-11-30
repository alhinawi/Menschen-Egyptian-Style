/*
 * Resolve the full printed sentence for a tapped word.
 * Page renderers give every word a `data-phrase` that is only its printed LINE
 * (or a text box fragment), so a wrapped sentence is cut mid-word and mid-sentence.
 * This reads the rendered words in reading order, joins wrapped lines of the same
 * column into one paragraph (undoing end-of-line hyphenation), splits the paragraph
 * into sentences and returns the sentence that holds the tapped word.
 */
export interface ResolvedSentence {sentence: string; paragraph: string; sentences: string[]; index: number}
interface Tok {el: HTMLElement; text: string; r: DOMRect; parent: Element | null; tap: boolean}
const HARD = '\u0001';
const ABBR = /(?:^|[\s(„"])(?:z|d|u|o|s|v|i|b|usw|bzw|ca|Nr|Dr|Hr|Fr|Tel|Str|Mio|Std|Min|vgl|ggf|evtl|inkl|etc|St|Prof|Abb|Bsp|Jh|geb|ev)\.$|^\s*[A-Za-z]\.$/;
const SKIP = 'button,select,option,input,textarea,.translation,.number,[aria-hidden="true"],.lnv-panelBox,.nkbListen,.meaningPopup';
const clean = (s: string) => s.replace(/[\u00ad\u200b\u2009]/g, '').replace(/\s+/g, ' ').trim();
const LABEL = /^(?:[a-z]|\d{1,2}[.)]?)\s+(?=[A-ZÄÖÜ„"])/;

function tokens(root: Element): Tok[] {
  const out: Tok[] = [];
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
    out.push({el, text, r, parent: el.parentElement, tap});
  });
  return out;
}

/** True when `b` continues the text run that ends at `a` (same line, or the line right below in the same column). */
function continues(a: Tok, b: Tok, colLeft: number): boolean {
  const h = Math.max(a.r.height, b.r.height, 8);
  const dy = (b.r.top + b.r.height / 2) - (a.r.top + a.r.height / 2);
  if (Math.abs(dy) < h * 0.45) return b.r.left >= a.r.right - h * 0.3 && b.r.left - a.r.right < h * 2.6; // same line
  if (dy > 0 && dy < h * 2.1) return Math.abs(b.r.left - colLeft) < h * 1.6 && b.r.left < a.r.right; // next line, same column
  return false;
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

/** Every tapWord under `root` mapped to its full sentence. One pass per page. */
export function resolveAll(root: Element): Map<HTMLElement, ResolvedSentence> {
  const toks = tokens(root);
  const result = new Map<HTMLElement, ResolvedSentence>();
  let i = 0;
  while (i < toks.length) {
    let j = i, colLeft = toks[i].r.left;
    while (j + 1 < toks.length && continues(toks[j], toks[j + 1], colLeft)) { j++; colLeft = Math.min(colLeft, toks[j].r.left); }
    // assemble run i..j
    let text = '';
    const pos: [number, number, Tok][] = [];
    for (let k = i; k <= j; k++) {
      const t = clean(toks[k].text);
      if (!t) continue;
      const prev = k > i ? toks[k - 1] : null;
      const newLine = !!prev && (toks[k].r.top + toks[k].r.height / 2) - (prev.r.top + prev.r.height / 2) > Math.max(prev.r.height, 8) * 0.45;
      if (prev && newLine && /[A-Za-zÄÖÜäöüß]-$/.test(text) && /^[a-zäöüß]/.test(t) && !/^(und|oder|bzw)\b/.test(t)) text = text.slice(0, -1); // Sekre- + tärin
      else if (text) {
        const ends = /[.!?…]["“”)]*$/.test(text) && !ABBR.test(text);
        const label = newLine && /^(?:[a-z]|\d{1,2}[.)]?)$/.test(t) && !!toks[k + 1] && /^[A-ZÄÖÜ„"]/.test(clean(toks[k + 1].text));
        text += newLine && (ends || label) ? HARD : ' ';
      }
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
      if (sentences[index] && (!w || sentences[index].includes(w))) result.set(tok.el, {sentence: sentences[index], paragraph, sentences, index});
    }
    i = j + 1;
  }
  return result;
}

export function resolveSentence(word: HTMLElement, root: Element | null = word.closest('[data-page],#pageStage,.page')): ResolvedSentence | null {
  return root ? resolveAll(root).get(word) ?? null : null;
}
