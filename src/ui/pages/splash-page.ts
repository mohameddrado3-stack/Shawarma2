import { MARK } from '../shell/chrome';

export function splashPage(): string {
  return `<main class="boot" aria-label="شاورما">
    ${MARK}
    <h1>شاورما</h1>
    <small>عالم تلج صغير</small>
    <span class="boot-line" aria-hidden="true"><i></i></span>
  </main>`;
}
