// A scan's index is not always the number printed on the page. In kb-a22 the scans from 84 on
// print two lower than their index (measured from the printed footers: scan 84 prints 82, 86
// prints 84, 88 prints 86, ... 98 prints 96; scans 84 and 85 are second scans of printed 82 and
// 83). A student told to open page 86 must see 86, and a link to #86 must open the scan printed
// 86. Page ids stay keyed by the scan index, so nothing else in the book data moves.
// The shift covers only the scans that print a number: the last one is scan 98, which prints 96.
// Scans 100 and 102 carry no number at all (back matter and the back cover), so they keep their
// index rather than getting a number worked out from the offset that is not on the paper.
const OFFSET: Record<string, {fromIndex: number; toIndex: number; by: number}> = {'kb-a22': {fromIndex: 84, toIndex: 98, by: 2}};

/** The number printed on the page, for a scan index. */
export function printedNumber(book: string, page: string | number): string {
  const n = Number(page);
  if (!Number.isFinite(n)) return String(page);
  const o = OFFSET[book];
  return String(o && n >= o.fromIndex && n <= o.toIndex ? n - o.by : n);
}

/** The scan-data book id for a library module: a module says book 'kb' and level 'A2.2', the
 * scans live under 'kb-a22'. */
export function scanBookId(book: string, level: string): string {
  return (book + '-' + level.replace('.', '')).toLowerCase();
}

/** The page in this module's own list whose printed number is `printed`, or null. Resolving
 * against the list and not against every scan keeps a printed number from landing on a duplicate
 * scan that the list no longer offers (printed 82 exists at scan 82 and, as a duplicate, at 84). */
export function scanPageForPrinted(book: string, printed: number, pages: string[]): string | null {
  for (const page of pages) if (printedNumber(book, page) === String(printed)) return page;
  return null;
}
