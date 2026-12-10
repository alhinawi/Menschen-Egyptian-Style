import {useContext, useEffect} from 'react';
import {ReaderContext} from './ReaderControls';
import type {ReaderStore} from './ReaderControls';
import {rememberLastPage} from '../last-page';

/**
 * Keeps the open book's last page on this device. The reader store publishes on every
 * page turn (and once when the book is ready), and the flip event covers a turn made by
 * the page-flip layer itself; the pageJump select is the fallback both of those end up
 * driving. The page token is read from the rendered page, never from the address, so a
 * stale hash left in a tab that was open across a deploy cannot store the wrong page.
 */
export function LastPageMemory({slug}: {slug: string}) {
  const store = useContext(ReaderContext) as ReaderStore | null;
  useEffect(() => {
    const record = () => {
      const pages = document.querySelectorAll<HTMLElement>('.page');
      const jump = document.querySelector<HTMLSelectElement>('#pageJump');
      const index = jump ? Number(jump.value) : 0;
      const token = pages[index]?.dataset.page;
      if (token) rememberLastPage(slug, token);
    };
    // The adapters mount before this effect runs, so the book is already on its page.
    record();
    const jump = document.querySelector<HTMLSelectElement>('#pageJump');
    jump?.addEventListener('change', record);
    (window as {menschenBook?: {on?: (name: string, fn: () => void) => void}}).menschenBook?.on?.('flip', record);
    const unsubscribe = store?.subscribe(record);
    return () => {
      jump?.removeEventListener('change', record);
      unsubscribe?.();
    };
  }, [slug, store]);
  return null;
}
