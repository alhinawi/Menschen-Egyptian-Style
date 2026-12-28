import {germanGloss} from './german-glosses';
import {useUiLanguage} from '../ui-language';
import {useTranslationLanguage} from './translation-language';
import {englishGloss} from './english-glosses';
import {useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import './automatic-translation.css';
import {meaningStore} from './meaningStore';

export function MeaningDialog() {
  const {t, language} = useUiLanguage();
  // A button's language and direction belong to its label, which is UI text, not to the sound it plays.
  // The ['♫ Device voice', ...] pair in ui-language.ts is intentionally left unused: not dead code, do not remove it.
  const labelLang = language === 'ar' ? 'ar-EG' : language;
  const labelDir = language === 'ar' ? 'rtl' : 'ltr';
  const {target} = useTranslationLanguage();
  const s = useSyncExternalStore(meaningStore.subscribe, meaningStore.getSnapshot, meaningStore.getSnapshot);
  const english = englishGloss(s.german);
  const german = germanGloss(s.german);
  const gloss = target==='de'?german:english;
  return createPortal(<dialog data-translation-language={target} data-translation-source={target!=='ar'?(gloss?'reviewed':'missing'):(s.machine?'machine':'curated')} data-translation-state={s.machineState} className="meaningPopup" onClose={() => meaningStore.act('pause')} onClick={e => {if (e.target === e.currentTarget) e.currentTarget.close();}}><div className="meaningHeader flex items-center justify-between gap-2"><div className="meaningModes flex gap-1.5"><button className={'meaningWord' + (s.mode === 'word' ? ' selected' : '')} type="button" lang="en" disabled={s.wordDisabled} onClick={() => meaningStore.act('word')}>Word</button><button className={'meaningSentence' + (s.mode === 'sentence' ? ' selected' : '')} type="button" lang="en" disabled={s.sentenceDisabled} onClick={() => meaningStore.act('sentence')}>Sentence</button></div><button type="button" className="meaningClose" aria-label="Close" onClick={e => (e.currentTarget.closest('dialog') as HTMLDialogElement | null)?.close()}>×</button></div><h3 lang="de" dir="ltr" className="meaningGerman">{s.german}</h3><div aria-live="polite" className="meaningArabicBlock"><p className="meaningArabic meaningTranslation" lang={target==='ar'?'ar-EG':target} dir={target==='ar'?'rtl':'ltr'}>{target==='ar'?s.arabic:(gloss || t(target==='de'?'German explanation is not available for this text.':'English translation is not available for this text.'))}</p>{target==='ar'&&s.machine&&s.arabic?<p className="machineMark" lang="ar-EG" dir="rtl">ترجمة آلية</p>:null}</div>{target==='ar'&&s.machineState==='error'&&<button type="button" className="machineRetry" lang="ar-EG" onClick={()=>meaningStore.act('retryTranslation')}>جرّب تاني</button>}<button type="button" className="pronounceButton" lang={labelLang} dir={labelDir} title={s.voice === 'device' ? t('No recording for this word, the device voice is used') : undefined} aria-label={s.voice === 'device' ? t('Play in the device voice') : undefined} disabled={s.audioDisabled} onClick={() => meaningStore.act('play')}>{t('♫ Listen')}</button></dialog>, document.body);
}
