import {applyDefaultUiLanguage, getUiLanguage, hasSavedUiLanguage, type UiLanguage} from './ui-language';
import {applyDefaultTranslationLanguage, hasSavedTranslationLanguage, TRANSLATION_COVERAGE} from './meanings/translation-language';

// Most common language of the visitor's country, limited to the languages the
// site ships (ar, en, de). Everything else opens in English. The UAE (Dubai)
// opens in English on purpose.
const ARABIC = new Set(['EG','SA','IQ','JO','KW','LB','LY','MA','DZ','TN','SD','SY','YE','OM','QA','BH','PS','MR']);
const GERMAN = new Set(['DE','AT','LI','CH']);
export function languageForCountry(country: string): UiLanguage {
  const c = country.trim().toUpperCase();
  return ARABIC.has(c) ? 'ar' : GERMAN.has(c) ? 'de' : 'en';
}

/** The visitor's own browser preference, limited to the languages the site ships.
 * Used only when the country lookup gives no answer, so a slow or blocked geo call
 * does not hand an Egyptian student an English interface. */
export function languageForBrowser(): UiLanguage | null {
  const tags: string[] = (navigator.languages && navigator.languages.length ? [...navigator.languages] : [navigator.language]);
  for (const tag of tags) {
    const base = String(tag || '').trim().toLowerCase().split(/[-_]/)[0];
    if (base === 'ar' || base === 'de' || base === 'en') return base;
  }
  return null;
}

/** Visitors who never chose an interface language get their country's language.
 * The translation follows the country only when the book has meanings in that
 * language; otherwise it opens in Egyptian Arabic, the language the book was
 * written for. A German visitor used to get a card saying no German explanation
 * existed. A saved choice always wins. The default is not saved, so it follows
 * the visitor, while an explicit pick persists. */
export async function applyGeoDefaults() {
  const needUi = !hasSavedUiLanguage(), needTr = !hasSavedTranslationLanguage();
  if (!needUi && !needTr) return;
  // The card, in order: an Arabic browser always gets Arabic (an Egyptian in England, or on a
  // foreign SIM or VPN, must not be handed an English card); otherwise the country's language
  // when the book has meanings in it; otherwise the interface language if that is Arabic;
  // otherwise English. The interface itself still follows the country.
  const applyTranslationDefault = (countryLang: UiLanguage) => {
    if (hasSavedTranslationLanguage()) return;
    // The card follows the interface the reader is looking at. A reader whose phone is English
    // and whose country is not Arabic, who then picks the Arabic interface himself, must not be
    // handed an English card for every word he taps: an Arabic interface always gets Arabic.
    if (getUiLanguage() === 'ar') { applyDefaultTranslationLanguage('ar'); return; }
    if (languageForBrowser() === 'ar') { applyDefaultTranslationLanguage('ar'); return; }
    if (TRANSLATION_COVERAGE[countryLang]) { applyDefaultTranslationLanguage(countryLang); return; }
    applyDefaultTranslationLanguage(getUiLanguage() === 'ar' ? 'ar' : 'en');
  };
  const apply = (lang: UiLanguage) => {
    if (needUi && !hasSavedUiLanguage()) applyDefaultUiLanguage(lang);
    applyTranslationDefault(lang);
  };
  // No answer from the country lookup (offline, slow, blocked): the interface reads the
  // browser's own preference instead of falling straight to English, but the translation
  // does not follow it. The book is Egyptian-Arabic-first and the center has no internet,
  // so an English phone must never hand a student English translations for a whole lesson.
  const fallback = () => {
    const lang = languageForBrowser();
    if (lang && needUi && !hasSavedUiLanguage()) applyDefaultUiLanguage(lang);
    applyTranslationDefault('ar');
  };
  try {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch('/api/geo', {signal: ctl.signal, cache: 'no-store'});
    clearTimeout(timer);
    const {country} = await r.json() as {country?: string};
    if (!country) {fallback(); return;}
    apply(languageForCountry(country));
  } catch { fallback(); }
}
