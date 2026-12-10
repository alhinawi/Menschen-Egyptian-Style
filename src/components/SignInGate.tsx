import {useEffect, useState} from 'react';
import {getAuthConfig, googleLoginUrl} from '../auth/api';
import {useAuth} from '../auth/useAuth';
import {useUiLanguage} from '../ui-language';
import {FREE_DAYS, isInstalled, noteVisitDay, visitDays} from '../visit-days';

/**
 * After three days of reading, the reader signs in with Google once.
 *
 * Three rules keep this from ever locking a class out:
 * - the installed app and the offline builds are exempt (isInstalled);
 * - the gate only stands while the device is online: offline the book opens and one
 *   line asks for the sign-in, so a centre with no internet keeps reading;
 * - a device with a stored account is never gated, and that token already lives in
 *   localStorage, so signed-in reading keeps working offline.
 */
export function SignInGate() {
  const {t} = useUiLanguage();
  const auth = useAuth();
  const [online, setOnline] = useState(true);
  const [googleOn, setGoogleOn] = useState(true);
  const [counted, setCounted] = useState(false);
  // a slow or blocked account check must not hide the gate forever
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (isInstalled()) return;
    noteVisitDay();
    setCounted(true);
    const timer = window.setTimeout(() => setWaited(true), 2500);
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    // A backend without the OAuth secrets cannot sign anyone in: no dead button.
    getAuthConfig().then(c => setGoogleOn(c.google)).catch(() => {});
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (!counted || isInstalled()) return null;
  if (auth.status === 'authed') return null;
  if (auth.status === 'loading' && !waited) return null;
  if (visitDays() <= FREE_DAYS) return null;

  if (!online) {
    return <div data-gate="notice" className="fixed inset-x-0 bottom-0 z-[95] bg-[#3f4438] px-4 py-2 text-center text-[12.5px] leading-snug text-white" role="status">
      {t('You can keep reading offline - sign in with Google when you are back online.')}
    </div>;
  }
  if (!googleOn) return null;

  return <div data-gate="gate" className="fixed inset-0 z-[95] flex items-center justify-center bg-[#f3f5ef]/97 p-6" role="dialog" aria-modal="true" aria-label={t('Continue with Google')}>
    <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-xl">
      <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-[var(--accent,#713c46)]/10 text-[22px] font-black text-[var(--accent,#713c46)]">3</div>
      <p className="text-[16px] font-bold leading-snug text-[#2b2620]">{t('Continue with Google')}</p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-[#5d5546]">{t('Three days of reading. Sign in once with Google so your progress is kept.')}</p>
      <a className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent,#713c46)] px-4 py-3 text-[15px] font-semibold text-white no-underline" href={googleLoginUrl()}>
        {t('Sign in with Google')}
      </a>
      <p className="mt-3 text-[11.5px] leading-snug text-[#8a7d63]">{t('You can keep reading offline - sign in with Google when you are back online.')}</p>
    </div>
  </div>;
}
