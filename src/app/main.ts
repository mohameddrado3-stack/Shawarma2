import '../styles/index.css';
import { App } from './app';
import { mountSky } from '../core/sky';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('App root element was not found');

// The v2 system draws on flat ground: no gradient field, no decorative canvas.
// The sky module stays in the tree for the games that still want it.
void mountSky;

new App(root).start();

// Offline support belongs to the built app only; on the dev server it would
// cache over the HMR session.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => {
      /* Private mode and some in-app browsers refuse; the app still runs online. */
    });
  });
}
