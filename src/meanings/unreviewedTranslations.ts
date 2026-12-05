// Machine translations, never reviewed, kept in their own file and never merged
// into the curated dictionaries. They are loaded only when a tapped word or
// sentence has no curated Egyptian-Arabic entry, so a reader still gets Arabic
// even when the live translation service is unreachable or rate limited.
// Review and replace them one by one; see docs/translations/README.md.
type Layer = {note?: string; entries: Record<string, string>};
let entries: Map<string, string> | null = null;
let loading: Promise<void> | null = null;
const key = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
export function loadUnreviewedTranslations(): Promise<void> {
  if (!loading) {
    loading = import('./unreviewed-machine-ar.json')
      .then(module => { entries = new Map(Object.entries((module.default as Layer).entries ?? {})); })
      .catch(() => { entries = new Map(); });
  }
  return loading;
}
/** The unreviewed Arabic for this text, if the layer is loaded and has it. */
export function unreviewedTranslation(text: string): string | undefined {
  if (!entries) { void loadUnreviewedTranslations(); return undefined; }
  return entries.get(key(text));
}
