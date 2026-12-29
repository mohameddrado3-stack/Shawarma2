import type { GameInfo } from '../../data/games';
import { progress } from '../../core/progress-manager';
import { ICON_BACK } from '../shell/chrome';

export function gamePage(game: GameInfo): string {
  const state = progress.getGame(game.id);
  const count = state.completedStages.length;
  const tint = game.theme === 'theme-rose' ? '#FF9EC0' : '#7FD3F5';

  const actions = game.id === 'art-studio'
    ? `<button class="action action--primary" data-art-open><span>ابدئي الرسم الحر</span><b aria-hidden="true">←</b></button>
       <button class="action" data-art-challenges-open><span>تحديات الرسم</span><small>20 تحدي</small></button>
       <button class="action" data-art-gallery><span>معرض رسوماتك</span><small>محفوظة على الجهاز</small></button>`
    : `<button class="action action--primary" data-memory-mode-select="normal"><span>ابدئي بهدوء</span><b aria-hidden="true">←</b></button>
       <button class="action" data-memory-mode-select="timed"><span>تحدي الوقت</span><small>مع عدّاد</small></button>`;

  return `<main class="screen" style="--tint:${tint}">
    <header class="screen-head">
      <button class="back" data-go-home aria-label="رجوع">${ICON_BACK}</button>
      <span class="head-label">${game.subtitle}</span>
      <span class="head-count">${count} مكتملة</span>
    </header>
    <div class="screen-body">
      <div class="landing-hero" aria-hidden="true">${game.art}</div>
      <h1 class="page-title">${game.title}</h1>
      <p class="page-note">${game.description}</p>
      <div class="actions">${actions}</div>
      <div class="landing-stats">
        <div class="stat"><span>مراحل مكتملة</span><strong>${count}</strong></div>
        <div class="stat"><span>المتاح</span><strong>${game.plannedStages ? `${game.plannedStages}+` : '—'}</strong></div>
      </div>
    </div>
  </main>`;
}
