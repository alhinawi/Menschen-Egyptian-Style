import {useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {selectionStore} from './selectionStore';

export function SelectionControls() {
  const s = useSyncExternalStore(selectionStore.subscribe, selectionStore.getSnapshot, selectionStore.getSnapshot);
  return <><button type="button" className="selectionModeToggle" lang="ar-EG" dir="rtl" aria-pressed={s.selecting}
    aria-label={s.selecting ? 'إلغاء وضع التحديد' : 'تشغيل وضع التحديد'} title={s.selecting ? 'إلغاء وضع التحديد' : 'تشغيل وضع التحديد'}
    onClick={() => selectionStore.act('toggleSelection')}>{s.selecting ? 'التحديد شغّال' : 'حدّد النص'}</button><span className="translationControls"><button aria-label={s.mode === 'word' ? 'Translate: Word' : 'Translate: Sentence'} title={s.mode === 'word' ? 'Translate: Word' : 'Translate: Sentence'} className="meaningModeToggle" type="button" lang="en" aria-pressed={s.mode === 'sentence'} onClick={() => selectionStore.act('toggleMode')}>{s.mode === 'word' ? 'Word' : 'Sentence'}</button></span>{createPortal(<button type="button" className="selectionMeaningAction" lang="en" hidden={s.actionHidden || !s.selecting} aria-label="Translate selection and listen" onPointerDown={e => e.preventDefault()} onClick={() => selectionStore.act('translate')}>Translate selection and listen</button>, document.body)}</>;
}
