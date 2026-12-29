export function splashPage(): string {
  return `<main class="splash-screen clean-splash" aria-label="شاورما">
    <div class="splash-emblem" aria-hidden="true">
      <svg viewBox="0 0 64 64"><rect x="8" y="11" width="23" height="42" rx="8" fill="#ee929b"/><rect x="33" y="11" width="23" height="42" rx="8" fill="#a78de0"/><circle cx="32" cy="32" r="5" fill="#ffffff"/></svg>
    </div>
    <p class="splash-kicker">عالم ألعابك</p><h1>شاورما</h1>
    <p class="splash-caption">لعبتين مختلفتين، وكل واحدة ليها عالمها.</p>
    <span class="splash-loader" aria-hidden="true"><i></i></span>
  </main>`;
}
