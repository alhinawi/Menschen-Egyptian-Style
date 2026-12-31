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
  return createPortal(<dialog data-translation-language={target} data-translation-source={target!=='ar'?(gloss?'reviewed':'missing'):(s.machine?'machine':'curated')} data-translation-state={s.machineState} className="meaningPopup" onClose={() => meaningStore.act('pause')} onClick={e => {
    if (e.target !== e.currentTarget) return;
    // A modal swallows the press that lands outside it, so a reader who taps one word and
    // then another loses the second tap: the dialog closes and nothing opens. Close first,
    // then hand the press to whatever word is underneath; only a press on empty page space
    // just closes. (reviewer, 2026-12-31)
    const at = { x: e.clientX, y: e.clientY };
    e.currentTarget.close();
    const under = document.elementFromPoint(at.x, at.y);
    const word = under?.closest('.tapWord, .tapSentence') as HTMLElement | null;
    if (word) {
      // The reader opens a word on pointerdown, not on click, so the press has to arrive as
      // a pointer event at the same place; a plain .click() would land on nothing.
      const box = word.getBoundingClientRect();
      const at2 = { bubbles: true, cancelable: true, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2, pointerType: 'mouse', isPrimary: true, button: 0 };
      word.dispatchEvent(new PointerEvent('pointerdown', { ...at2, buttons: 1 }));
      word.dispatchEvent(new PointerEvent('pointerup', { ...at2, buttons: 0 }));
      word.dispatchEvent(new MouseEvent('click', { ...at2, buttons: 0 }));
    }
  }}><div className="meaningHeader flex items-center justify-between gap-2"><div className="meaningModes flex gap-1.5"><button className={'meaningWord' + (s.mode === 'word' ? ' selected' : '')} type="button" lang="en" disabled={s.wordDisabled} onClick={() => meaningStore.act('word')}>Word</button><button className={'meaningSentence' + (s.mode === 'sentence' ? ' selected' : '')} type="button" lang="en" disabled={s.sentenceDisabled} onClick={() => meaningStore.act('sentence')}>Sentence</button></div><button type="button" className="meaningClose" aria-label="Close" onClick={e => (e.currentTarget.closest('dialog') as HTMLDialogElement | null)?.close()}>×</button></div><h3 lang="de" dir="ltr" className="meaningGerman">{s.german}</h3><div aria-live="polite" className="meaningArabicBlock"><p className="meaningArabic meaningTranslation" lang={target==='ar'?'ar-EG':target} dir={target==='ar'?'rtl':'ltr'}>{target==='ar'?s.arabic:(gloss || t(target==='de'?'German explanation is not available for this text.':'English translation is not available for this text.'))}</p>{target==='ar'&&s.machine&&s.arabic?<p className="machineMark" lang="ar-EG" dir="rtl">ترجمة آلية</p>:null}</div>{target==='ar'&&s.machineState==='error'&&<button type="button" className="machineRetry" lang="ar-EG" onClick={()=>meaningStore.act('retryTranslation')}>جرّب تاني</button>}<button type="button" className="pronounceButton" lang={labelLang} dir={labelDir} title={s.voice === 'device' ? t('No recording for this word, the device voice is used') : undefined} aria-label={s.voice === 'device' ? t('Play in the device voice') : undefined} disabled={s.audioDisabled} onClick={() => meaningStore.act('play')}>{t('♫ Listen')}</button></dialog>, document.body);
}
