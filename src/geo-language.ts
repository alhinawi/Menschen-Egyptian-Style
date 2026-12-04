import {applyDefaultUiLanguage, hasSavedUiLanguage, type UiLanguage} from './ui-language';
import {applyDefaultTranslationLanguage, hasSavedTranslationLanguage} from './meanings/translation-language';

// Most common language of the visitor's country, limited to the languages the
// site ships (ar, en, de). Everything else opens in English. The UAE (Dubai)
// opens in English on purpose.
const ARABIC = new Set(['EG','SA','IQ','JO','KW','LB','LY','MA','DZ','TN','SD','SY','YE','OM','QA','BH','PS','MR']);
const GERMAN = new Set(['DE','AT','LI','CH']);
export function languageForCountry(country: string): UiLanguage {
  const c = country.trim().toUpperCase();
  return ARABIC.has(c) ? 'ar' : GERMAN.has(c) ? 'de' : 'en';
}

/** Visitors who never chose a language get their country's language, for both
 * the interface and the translation. A saved choice always wins. The default
 * is not saved, so it follows the visitor, while an explicit pick persists. */
export async function applyGeoDefaults() {
  const needUi = !hasSavedUiLanguage(), needTr = !hasSavedTranslationLanguage();
  if (!needUi && !needTr) return;
  try {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch('/api/geo', {signal: ctl.signal, cache: 'no-store'});
    clearTimeout(timer);
    const {country} = await r.json() as {country?: string};
    if (!country) return;
    const lang = languageForCountry(country);
    if (needUi && !hasSavedUiLanguage()) applyDefaultUiLanguage(lang);
    if (needTr && !hasSavedTranslationLanguage()) applyDefaultTranslationLanguage(lang);
  } catch { /* offline or no endpoint: keep English UI and Arabic translation */ }
}
