// Library structure for the slide-out navigation: books, levels, lessons and
// every page each module renders. Page numbers are the printed Seite numbers,
// in the exact order the modules render them.
export interface LessonInfo {
  label: string;
  short: string;
  pages: number[];
}

export interface ModuleInfo {
  slug: string;
  book: 'kb' | 'ab';
  level: 'A1.1' | 'A1.2' | 'A2.1' | 'A2.2' | 'B1.1' | 'B1.2';
  lessons: LessonInfo[];
  extras: number[];
}

const range = (from: number, to: number): number[] =>
  Array.from({length: to - from + 1}, (_, i) => from + i);

const lesson = (n: number | string, pages: number[], short?: string): LessonInfo => ({
  label: typeof n === 'number' ? `Lektion ${n}` : n,
  short: short ?? (typeof n === 'number' ? `L${n}` : 'MP'),
  pages,
});

export const MODULE_ORDER: string[] = [
  'index', 'l2-3', 'l4-6', 'l7-9', 'l10-12',
  'kb-a12-l13-16', 'kb-a12-l17-20', 'l21-24',
  'ab1', 'ab2', 'ab3', 'abm1', 'ab4-6', 'ab-l7-9', 'ab-l10-12',
  'ab-a12-l13-16', 'ab-a12-l17-20', 'ab-a12-l21-24',
  'kb-a21-m1', 'kb-a21-m2', 'kb-a21-m3', 'kb-a21-m4', 'kb-a21-m5', 'ab-a21-m1', 'ab-a21-m2', 'ab-a21-m3', 'ab-a21-m4', 'ab-a21-m5', 'kb-a22-m1', 'kb-a22-m2', 'kb-a22-m3', 'kb-a22-m4', 'kb-a22-m5', 'kb-b11-m1', 'kb-b11-m2', 'kb-b11-m3', 'kb-b11-m4', 'kb-b11-m5', 'kb-b12-m1', 'kb-b12-m2', 'kb-b12-m3', 'kb-b12-m4', 'kb-b12-m5', 'ab-a22-m1', 'ab-a22-m2', 'ab-a22-m3', 'ab-a22-m4', 'ab-a22-m5', 'ab-b11-m1', 'ab-b11-m2', 'ab-b11-m3', 'ab-b11-m4', 'ab-b11-m5', 'ab-b12-m1', 'ab-b12-m2', 'ab-b12-m3', 'ab-b12-m4', 'ab-b12-m5',
];

export const MODULES: Record<string, ModuleInfo> = {
  'index': {slug: 'index', book: 'kb', level: 'A1.1', lessons: [lesson(1, range(9, 12))], extras: []},
  'l2-3': {slug: 'l2-3', book: 'kb', level: 'A1.1', lessons: [lesson(2, range(13, 16)), lesson(3, range(17, 20)), lesson('Modul-Plus', range(21, 24))], extras: []},
  'l4-6': {slug: 'l4-6', book: 'kb', level: 'A1.1', lessons: [lesson(4, range(25, 28)), lesson(5, range(29, 32)), lesson(6, range(33, 36)), lesson('Modul-Plus', range(37, 40))], extras: []},
  'l7-9': {slug: 'l7-9', book: 'kb', level: 'A1.1', lessons: [lesson(7, range(41, 44)), lesson(8, range(45, 48)), lesson(9, range(49, 52)), lesson('Modul-Plus', range(53, 56))], extras: []},
  'l10-12': {slug: 'l10-12', book: 'kb', level: 'A1.1', lessons: [lesson(10, range(57, 60)), lesson(11, range(61, 64)), lesson(12, range(65, 68)), lesson('Modul-Plus', range(69, 72))], extras: [73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96]},
  'kb-a12-l13-16': {slug: 'kb-a12-l13-16', book: 'kb', level: 'A1.2', lessons: [lesson(13, range(9, 12)), lesson(14, range(13, 16)), lesson(15, range(17, 20)), lesson('Modul-Plus', range(21, 24)), lesson(16, range(25, 28))], extras: []},
  'kb-a12-l17-20': {slug: 'kb-a12-l17-20', book: 'kb', level: 'A1.2', lessons: [lesson(17, range(29, 32)), lesson(18, range(33, 36)), lesson('Modul-Plus 6', range(37, 40)), lesson(19, range(41, 44)), lesson(20, range(45, 48))], extras: []},
  'l21-24': {slug: 'l21-24', book: 'kb', level: 'A1.2', lessons: [lesson(21, range(49, 52)), lesson(22, range(53, 56)), lesson(23, range(57, 60)), lesson(24, range(61, 64)), lesson('Modul-Plus', range(65, 68))], extras: [69, 70, 71, 72, 73, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95]},
  'ab1': {slug: 'ab1', book: 'ab', level: 'A1.1', lessons: [lesson(1, range(6, 11))], extras: []},
  'ab2': {slug: 'ab2', book: 'ab', level: 'A1.1', lessons: [lesson(2, range(12, 17))], extras: []},
  'ab3': {slug: 'ab3', book: 'ab', level: 'A1.1', lessons: [lesson(3, range(18, 23))], extras: []},
  'abm1': {slug: 'abm1', book: 'ab', level: 'A1.1', lessons: [lesson('Modul-Plus 1', range(24, 29))], extras: []},
  'ab4-6': {slug: 'ab4-6', book: 'ab', level: 'A1.1', lessons: [lesson(4, range(30, 35)), lesson(5, range(36, 41)), lesson(6, range(42, 47)), lesson('Modul-Plus', range(48, 53))], extras: []},
  'ab-l7-9': {slug: 'ab-l7-9', book: 'ab', level: 'A1.1', lessons: [lesson(7, range(54, 59)), lesson(8, range(60, 65)), lesson(9, range(66, 71)), lesson('Modul-Plus', range(72, 77))], extras: []},
  'ab-l10-12': {slug: 'ab-l10-12', book: 'ab', level: 'A1.1', lessons: [lesson(10, range(78, 83)), lesson(11, range(84, 89)), lesson(12, range(90, 95)), lesson('Modul-Plus', range(96, 101))], extras: []},
  'ab-a12-l13-16': {slug: 'ab-a12-l13-16', book: 'ab', level: 'A1.2', lessons: [lesson(13, range(6, 11)), lesson(14, range(12, 17)), lesson(15, range(18, 23)), lesson(16, range(24, 29)), lesson('Modul-Plus', range(30, 35))], extras: []},
  'ab-a12-l17-20': {slug: 'ab-a12-l17-20', book: 'ab', level: 'A1.2', lessons: [lesson(17, range(36, 41)), lesson(18, range(42, 47)), lesson(19, range(48, 53)), lesson(20, range(54, 59)), lesson('Modul-Plus', range(60, 65))], extras: []},
  'kb-a21-m1': {slug: 'kb-a21-m1', book: 'kb', level: 'A2.1', lessons: [lesson('Die erste Stunde im Kurs', [8], 'S8'), lesson(1, range(9, 12)), lesson(2, range(13, 16)), lesson(3, range(17, 24))], extras: []},
  'kb-a21-m2': {slug: 'kb-a21-m2', book: 'kb', level: 'A2.1', lessons: [lesson(4, range(25, 28)), lesson(5, range(29, 32)), lesson(6, range(33, 36)), lesson('Modul-Plus', range(37, 40))], extras: []},
  'kb-a21-m3': {slug: 'kb-a21-m3', book: 'kb', level: 'A2.1', lessons: [lesson(7, range(41, 44)), lesson(8, range(45, 48)), lesson(9, range(49, 52)), lesson('Modul-Plus', range(53, 56))], extras: []},
  'kb-a21-m4': {slug: 'kb-a21-m4', book: 'kb', level: 'A2.1', lessons: [lesson(10, range(57, 60)), lesson(11, range(61, 64)), lesson(12, range(65, 68)), lesson('Modul-Plus', range(69, 72))], extras: []},
  'kb-a21-m5': {slug: 'kb-a21-m5', book: 'kb', level: 'A2.1', lessons: [lesson('Aktionsseiten', range(73, 92)), lesson('Wortliste', range(93, 101))], extras: []},
  'ab-a21-m1': {slug: 'ab-a21-m1', book: 'ab', level: 'A2.1', lessons: [lesson(1, range(6, 11)), lesson(2, range(12, 17)), lesson(3, range(18, 23)), lesson('Modul-Plus', range(24, 29))], extras: []},
  'ab-a21-m2': {slug: 'ab-a21-m2', book: 'ab', level: 'A2.1', lessons: [lesson(4, range(30, 35)), lesson(5, range(36, 41)), lesson(6, range(42, 47)), lesson('Modul-Plus', range(48, 53))], extras: []},
  'ab-a21-m3': {slug: 'ab-a21-m3', book: 'ab', level: 'A2.1', lessons: [lesson(7, range(54, 59)), lesson(8, range(60, 65)), lesson(9, range(66, 71)), lesson('Modul-Plus', range(72, 77))], extras: []},
  'ab-a21-m4': {slug: 'ab-a21-m4', book: 'ab', level: 'A2.1', lessons: [lesson(10, range(78, 83)), lesson(11, range(84, 89)), lesson(12, range(90, 95)), lesson('Modul-Plus', range(96, 101))], extras: []},
  'ab-a21-m5': {slug: 'ab-a21-m5', book: 'ab', level: 'A2.1', lessons: [lesson('Anhang', range(102, 108))], extras: []},
  'kb-a22-m1': {slug: 'kb-a22-m1', book: 'kb', level: 'A2.2', lessons: [lesson('Die erste Stunde im Kurs', [8], 'S8'), lesson(13, range(9, 12)), lesson(14, range(13, 16)), lesson(15, range(17, 24))], extras: []},
  'kb-a22-m2': {slug: 'kb-a22-m2', book: 'kb', level: 'A2.2', lessons: [lesson(16, range(25, 28)), lesson(17, range(29, 32)), lesson(18, range(33, 36)), lesson('Modul-Plus', range(37, 40))], extras: []},
  'kb-a22-m3': {slug: 'kb-a22-m3', book: 'kb', level: 'A2.2', lessons: [lesson(19, range(41, 44)), lesson(20, range(45, 48)), lesson(21, range(49, 52)), lesson('Modul-Plus', range(53, 56))], extras: []},
  'kb-a22-m4': {slug: 'kb-a22-m4', book: 'kb', level: 'A2.2', lessons: [lesson(22, range(57, 60)), lesson(23, range(61, 64)), lesson(24, range(65, 68)), lesson('Modul-Plus', range(69, 72))], extras: []},
  'kb-a22-m5': {slug: 'kb-a22-m5', book: 'kb', level: 'A2.2', lessons: [lesson('Aktionsseiten', range(73, 92)), lesson('Wortliste', range(93, 103))], extras: []},
  'ab-a22-m1': {slug: 'ab-a22-m1', book: 'ab', level: 'A2.2', lessons: [lesson(13, range(6, 11)), lesson(14, range(12, 17)), lesson(15, range(18, 23)), lesson('Modul-Plus', range(24, 29))], extras: []},
  'ab-a22-m2': {slug: 'ab-a22-m2', book: 'ab', level: 'A2.2', lessons: [lesson(16, range(30, 35)), lesson(17, range(36, 41)), lesson(18, range(42, 47)), lesson('Modul-Plus', range(48, 53))], extras: []},
  'ab-a22-m3': {slug: 'ab-a22-m3', book: 'ab', level: 'A2.2', lessons: [lesson(19, range(54, 59)), lesson(20, range(60, 65)), lesson(21, range(66, 71)), lesson('Modul-Plus', range(72, 77))], extras: []},
  'ab-a22-m4': {slug: 'ab-a22-m4', book: 'ab', level: 'A2.2', lessons: [lesson(22, range(78, 83)), lesson(23, range(84, 89)), lesson(24, range(90, 95)), lesson('Modul-Plus', range(96, 101))], extras: []},
  'ab-a22-m5': {slug: 'ab-a22-m5', book: 'ab', level: 'A2.2', lessons: [lesson('Anhang', range(102, 110))], extras: []},
  'kb-b11-m1': {slug: 'kb-b11-m1', book: 'kb', level: 'B1.1', lessons: [lesson('Inhalt und Vorwort', range(3, 7), 'S3'), lesson('Die erste Stunde im Kurs', [8], 'S8'), lesson(1, range(9, 12)), lesson(2, range(13, 16)), lesson(3, range(17, 22)), lesson('Modul-Plus', range(23, 26))], extras: []},
  'kb-b11-m2': {slug: 'kb-b11-m2', book: 'kb', level: 'B1.1', lessons: [lesson(4, range(27, 30)), lesson(5, range(31, 34)), lesson(6, range(35, 40)), lesson('Modul-Plus', range(41, 44))], extras: []},
  'kb-b11-m3': {slug: 'kb-b11-m3', book: 'kb', level: 'B1.1', lessons: [lesson(7, range(45, 48)), lesson(8, range(49, 52)), lesson(9, range(53, 58)), lesson('Modul-Plus', range(59, 62))], extras: []},
  'kb-b11-m4': {slug: 'kb-b11-m4', book: 'kb', level: 'B1.1', lessons: [lesson(10, range(63, 66)), lesson(11, range(67, 70)), lesson(12, range(71, 76)), lesson('Modul-Plus', range(77, 80))], extras: []},
  'kb-b11-m5': {slug: 'kb-b11-m5', book: 'kb', level: 'B1.1', lessons: [lesson('Aktionsseiten', range(81, 92)), lesson('Wortliste', range(93, 99)), lesson('Anhang', [101, 103], 'Anhang')], extras: []},
  'kb-b12-m1': {slug: 'kb-b12-m1', book: 'kb', level: 'B1.2', lessons: [lesson('Inhalt und Vorwort', range(3, 7), 'S3'), lesson('Die erste Stunde im Kurs', [8], 'S8'), lesson(13, range(9, 12)), lesson(14, range(13, 16)), lesson(15, range(17, 22)), lesson('Modul-Plus', range(23, 26))], extras: []},
  'kb-b12-m2': {slug: 'kb-b12-m2', book: 'kb', level: 'B1.2', lessons: [lesson(16, range(27, 30)), lesson(17, range(31, 34)), lesson(18, range(35, 40)), lesson('Modul-Plus', range(41, 44))], extras: []},
  'kb-b12-m3': {slug: 'kb-b12-m3', book: 'kb', level: 'B1.2', lessons: [lesson(19, range(45, 48)), lesson(20, range(49, 52)), lesson(21, range(53, 58)), lesson('Modul-Plus', range(59, 62))], extras: []},
  'kb-b12-m4': {slug: 'kb-b12-m4', book: 'kb', level: 'B1.2', lessons: [lesson(22, range(63, 66)), lesson(23, range(67, 70)), lesson(24, range(71, 76)), lesson('Modul-Plus', range(77, 80))], extras: []},
  'kb-b12-m5': {slug: 'kb-b12-m5', book: 'kb', level: 'B1.2', lessons: [lesson('Aktionsseiten', range(81, 97)), lesson('Wortliste', range(98, 104)), lesson('Anhang', range(105, 108), 'Anhang')], extras: []},
  // AB B1.1 is built from the real Arbeitsbuch scans (printed pages 1-111); the
  // pages are the book's own Seite numbers, from its Inhalt. The old audio-only
  // layout is recoverable in git history at b4bf4b7f.
  'ab-b11-m1': {slug: 'ab-b11-m1', book: 'ab', level: 'B1.1', lessons: [lesson('Inhalt', range(3, 7), 'S3'), lesson(1, range(8, 13)), lesson(2, range(14, 19)), lesson(3, range(20, 27)), lesson('Modul-Plus', range(28, 33))], extras: []},
  'ab-b11-m2': {slug: 'ab-b11-m2', book: 'ab', level: 'B1.1', lessons: [lesson(4, range(34, 41)), lesson(5, range(42, 47)), lesson(6, range(48, 53)), lesson('Modul-Plus', range(54, 59))], extras: []},
  'ab-b11-m3': {slug: 'ab-b11-m3', book: 'ab', level: 'B1.1', lessons: [lesson(7, range(60, 65)), lesson(8, range(66, 71)), lesson(9, range(72, 79)), lesson('Modul-Plus', range(80, 85))], extras: []},
  'ab-b11-m4': {slug: 'ab-b11-m4', book: 'ab', level: 'B1.1', lessons: [lesson(10, range(86, 93)), lesson(11, range(94, 99)), lesson(12, range(100, 105)), lesson('Modul-Plus', range(106, 111))], extras: []},
  'ab-b11-m5': {slug: 'ab-b11-m5', book: 'ab', level: 'B1.1', lessons: [lesson('Alle Titel', [13], 'Alle')], extras: []},
  'ab-b12-m1': {slug: 'ab-b12-m1', book: 'ab', level: 'B1.2', lessons: [lesson('Vorwort und Inhalt', range(3, 5), 'S3'), lesson(13, range(6, 11)), lesson(14, range(12, 17)), lesson(15, range(18, 25)), lesson('Modul-Plus', range(26, 31))], extras: []},
  'ab-b12-m2': {slug: 'ab-b12-m2', book: 'ab', level: 'B1.2', lessons: [lesson(16, range(32, 37)), lesson(17, range(38, 43)), lesson(18, range(44, 51)), lesson('Modul-Plus', range(52, 57))], extras: []},
  'ab-b12-m3': {slug: 'ab-b12-m3', book: 'ab', level: 'B1.2', lessons: [lesson(19, range(58, 63)), lesson(20, range(64, 69)), lesson(21, range(70, 77)), lesson('Modul-Plus', range(78, 83))], extras: []},
  'ab-b12-m4': {slug: 'ab-b12-m4', book: 'ab', level: 'B1.2', lessons: [lesson(22, range(84, 89)), lesson(23, range(90, 95)), lesson(24, range(96, 103)), lesson('Modul-Plus', range(104, 109))], extras: []},
  'ab-b12-m5': {slug: 'ab-b12-m5', book: 'ab', level: 'B1.2', lessons: [lesson('Anhang', range(110, 116), 'Anhang')], extras: []},
  'ab-a12-l21-24': {slug: 'ab-a12-l21-24', book: 'ab', level: 'A1.2', lessons: [lesson(21, range(66, 71)), lesson(22, range(72, 77)), lesson(23, range(78, 83)), lesson(24, range(84, 89)), lesson('Modul-Plus', range(90, 95))], extras: range(96, 105)},
};

export interface BookInfo {
  id: 'kb' | 'ab';
  title: string;
  subtitle: string;
  cover: string;
}

export const BOOKS: BookInfo[] = [
  {id: 'kb', title: 'Kursbuch', subtitle: 'Coursebook · 24 Lektionen', cover: 'assets/kb-a11-cover.jpg'},
  {id: 'ab', title: 'Arbeitsbuch', subtitle: 'Workbook · 24 Lektionen', cover: 'assets/ab-a11-cover.jpg'},
];

export interface LessonEntry extends LessonInfo {
  slug: string;
}

/** Every lesson of one book level, across its modules, in reading order. */
export function levelLessons(book: 'kb' | 'ab', level: 'A1.1' | 'A1.2' | 'A2.1' | 'A2.2' | 'B1.1' | 'B1.2'): LessonEntry[] {
  const out: LessonEntry[] = [];
  for (const slug of MODULE_ORDER) {
    const mod = MODULES[slug];
    if (!mod || mod.book !== book || mod.level !== level) continue;
    for (const l of mod.lessons) out.push({...l, slug});
  }
  return out;
}

/** Modules that carry extra (Anhang) pages for one book level. */
export function levelExtras(book: 'kb' | 'ab', level: 'A1.1' | 'A1.2' | 'A2.1' | 'A2.2' | 'B1.1' | 'B1.2'): LessonEntry[] {
  return MODULE_ORDER.filter(slug => {
    const mod = MODULES[slug];
    return mod && mod.book === book && mod.level === level && mod.extras.length > 0;
  }).map(slug => ({label: 'Extras', short: 'Extras', pages: MODULES[slug]!.extras, slug}));
}

/** Ordered page tokens a module renders: 'cover' first on the index module. */
export function modulePages(slug: string): string[] {
  const mod = MODULES[slug];
  if (!mod) return [];
  const pages = mod.lessons.flatMap(l => l.pages).concat(mod.extras).map(String);
  if (slug === 'index') return ['cover', 'howto', ...pages];
  if (slug === 'ab1') return ['abcover', 'howto', ...pages];
  if (slug === 'kb-a12-l13-16') return ['cover', 'howto', ...pages];
  if (slug === 'ab-a12-l13-16') return ['abcover', 'howto', ...pages];
  if (slug === 'kb-a21-m1' || slug === 'kb-a21-m2' || slug === 'kb-a21-m3' || slug === 'kb-a21-m4' || slug === 'kb-a21-m5' || slug.startsWith('kb-a22-') || slug.startsWith('kb-b11-') || slug.startsWith('kb-b12-')) return ['cover', 'howto', ...pages];
  if (slug.startsWith('ab-a21-') || slug.startsWith('ab-a22-') || slug.startsWith('ab-b11-') || slug.startsWith('ab-b12-')) return ['abcover', 'howto', ...pages];
  return pages;
}

export function lessonUrl(entry: LessonEntry): string {
  return `${entry.slug}.html#${entry.pages[0]}`;
}

/** The module that renders a given printed page of a book level. */
export function findModuleForPage(book: 'kb' | 'ab', level: 'A1.1' | 'A1.2' | 'A2.1' | 'A2.2' | 'B1.1' | 'B1.2', page: number): ModuleInfo | null {
  for (const slug of MODULE_ORDER) {
    const mod = MODULES[slug];
    if (!mod || mod.book !== book || mod.level !== level) continue;
    if (mod.lessons.some(l => l.pages.includes(page)) || mod.extras.includes(page)) return mod;
  }
  return null;
}

/** The lesson inside a module that contains a printed page (null for cover/extras). */
export function lessonForPage(mod: ModuleInfo, page: number): LessonInfo | null {
  return mod.lessons.find(l => l.pages.includes(page)) ?? null;
}

/** Cover destination follows the selected level, never the other volume. */
export function levelCover(book: 'kb' | 'ab', level: 'A1.1' | 'A1.2' | 'A2.1' | 'A2.2' | 'B1.1' | 'B1.2') {
  if (level === 'A2.1') return {slug: `${book}-a21-m1`, token: book === 'kb' ? 'cover' : 'abcover'};
  if (level === 'B1.2') return {slug: `${book}-b12-m1`, token: book === 'kb' ? 'cover' : 'abcover'};
  if (level === 'B1.1') return {slug: book === 'kb' ? 'kb-b11-m1' : 'ab-b11-m1', token: book === 'kb' ? 'cover' : 'abcover'};
  if (level === 'A2.2') return {slug: `${book}-a22-m1`, token: book === 'kb' ? 'cover' : 'abcover'};
  return {slug: level === 'A1.2' ? `${book}-a12-l13-16` : book === 'kb' ? 'index' : 'ab1', token: book === 'kb' ? 'cover' : 'abcover'};
}
