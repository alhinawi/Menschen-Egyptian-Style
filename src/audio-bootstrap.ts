// Install lightweight hooks synchronously so the first play works.
//
// The source is resolved at the moment it is assigned, so an audio element never asks the app
// origin for a recording. On production that path answers with the app shell as text/html and the
// media element fails with a format error, which is the failure this prevents: markers, adapters
// and the meanings panel all assign a bare "assets/...mp3" string, and until now the rewrite
// happened later, inside play(), with the service worker as the only safety net for a first visit,
// where no worker is controlling yet.
import {trackAudioUrl} from './tts-audio';

const hasHttpSource = (a: HTMLAudioElement) => {
  const src = a.getAttribute('src') || a.querySelector('source')?.getAttribute('src');
  return !!src && !src.startsWith('blob:');
};

function resolve(value: string): string {
  if (!value || value.startsWith('blob:') || value.startsWith('data:')) return value;
  return trackAudioUrl(value);
}

// One place, so every assignment site is covered, including ones added later. setAttribute still
// bypasses this, which is what toCdn below is for.
function installSrcResolver() {
  const proto = HTMLMediaElement.prototype as unknown as { src: string };
  const desc = Object.getOwnPropertyDescriptor(proto, 'src');
  if (!desc?.set || (desc.set as { __menschenResolved?: boolean }).__menschenResolved) return;
  const original = desc.set;
  const set = function (this: HTMLMediaElement, value: string) {
    original.call(this, typeof value === 'string' ? resolve(value) : value);
  };
  (set as { __menschenResolved?: boolean }).__menschenResolved = true;
  Object.defineProperty(proto, 'src', { ...desc, set });
}

const toCdn = (a: HTMLAudioElement) => {
  const attr = a.getAttribute('src');
  if (attr && !attr.startsWith('blob:')) {
    const cdn = resolve(attr);
    if (cdn !== attr) a.src = cdn;
    return;
  }
  const child = a.querySelector('source');
  const s = child?.getAttribute('src');
  if (child && s && !s.startsWith('blob:')) {
    const cdn = resolve(s);
    if (cdn !== s) { child.setAttribute('src', cdn); a.load(); }
  }
};

export function installSeekableAudio() {
  installSrcResolver();
  const realPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    if (this instanceof HTMLAudioElement && this.dataset.readerAudioRole !== 'feedback') {
      toCdn(this);
      if (hasHttpSource(this)) void import('./seekable-audio').then(m => m.ensureSeekable(this as HTMLAudioElement)).catch(() => {});
    }
    return realPlay.call(this);
  };
  // A source attribute written after the fact still has to reach the right origin.
  document.addEventListener('loadedmetadata', event => {
    const a = event.target;
    if (a instanceof HTMLAudioElement && a.dataset.readerAudioRole !== 'feedback' && hasHttpSource(a)) toCdn(a);
  }, true);
}
