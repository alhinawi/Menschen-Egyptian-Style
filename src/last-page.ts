import {MODULES, levelCover, modulePages} from './library-data';

/**
 * The page each book was last open on, kept on this device.
 *
 * Opening a book returns to that page; the book's first page is only for a book
 * this device has never opened. It is one plain localStorage entry per book, so
 * nothing here needs the network: the reader reopens on the right page offline,
 * in the installed app, and after a reload of a stale tab.
 */

type BookId = 'kb' | 'ab';
type Level = 'A1.1' | 'A1.2' | 'A2.1' | 'A2.2' | 'B1.1' | 'B1.2';

export interface PageRef {
  slug: string;
  token: string;
}

const KEY = 'menschen-last-page';
const storageKey = (book: BookId, level: Level) => `${KEY}:${book}:${level}`;

/** Records the page the reader is on. Called on every page turn. */
export function rememberLastPage(slug: string, token: string): void {
  const mod = MODULES[slug];
  if (!mod || !token) return;
  // A page the module no longer renders (a book rebuilt without it) is not a place to
  // come back to, so it is never stored in the first place.
  if (!modulePages(slug).includes(token)) return;
  try {
    localStorage.setItem(storageKey(mod.book, mod.level), JSON.stringify({slug, token}));
  } catch {
    /* Private mode or a full store must not stop the reader turning pages. */
  }
}

/** The last page read in one book, or null when this device never opened it. */
export function lastPageOf(book: BookId, level: Level): PageRef | null {
  try {
    const raw = localStorage.getItem(storageKey(book, level));
    if (!raw) return null;
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return null;
    const {slug, token} = saved as Partial<PageRef>;
    if (typeof slug !== 'string' || typeof token !== 'string') return null;
    const mod = MODULES[slug];
    // The book must still own that module and still render that page.
    if (!mod || mod.book !== book || mod.level !== level) return null;
    if (!modulePages(slug).includes(token)) return null;
    return {slug, token};
  } catch {
    return null;
  }
}

/** Where a book opens: the page last read in it, else its cover. */
export function bookEntry(book: BookId, level: Level): PageRef {
  return lastPageOf(book, level) ?? levelCover(book, level);
}

/** The page a bare book address should open instead, or null to leave it alone.
 *  Only a book's entry address is redirected, and only when the address names no page
 *  of its own: a link to a page is the reader's own choice and is never overridden. */
export function resumeEntry(file: string): PageRef | null {
  const slug = file.replace(/\.html$/, '');
  const mod = MODULES[slug];
  if (!mod) return null;
  const cover = levelCover(mod.book, mod.level);
  if (cover.slug !== slug) return null;
  const last = lastPageOf(mod.book, mod.level);
  if (!last) return null;
  if (last.slug === cover.slug && last.token === cover.token) return null;
  return last;
}
