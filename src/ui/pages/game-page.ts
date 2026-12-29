import type { GameInfo } from '../../data/games';
import { progress } from '../../core/progress-manager';
import { ART_LINE, ICON_BACK, MEMORY_LINE, tabbar } from '../shell/chrome';

export function gamePage(game: GameInfo): string {
  const state = progress.getGame(game.id);
  const count = state.completedStages.length;
  const art = game.id === 'art-studio' ? ART_LINE : MEMORY_LINE;

  const actions = game.id === 'art-studio'
    ? `<button class="btn btn--primary" data-art-open>ابدئي الرسم الحر</button>
       <button class="btn btn--soft" data-art-challenges-open>تحديات الرسم <b>20</b></button>
       <button class="btn btn--soft" data-art-gallery>معرض رسوماتك</button>`
    : `<button class="btn btn--primary" data-memory-mode-select="normal">لعب عادي</button>
       <button class="btn btn--soft" data-memory-mode-select="timed">تحدي الوقت</button>`;

  return `<main class="screen screen-enter has-tabs">
    <header class="screen-head">
      <button class="back" data-go-home aria-label="رجوع">${ICON_BACK}</button>
      <span class="head-label">${game.subtitle}</span>
      <span class="head-count">${count} مكتملة</span>
    </header>
    <div class="screen-body">
      <div class="landing-art" aria-hidden="true">${art}</div>
      <h1 class="page-title">${game.title}</h1>
      <p class="page-note">${game.description}</p>
      <div class="actions">${actions}</div>
      <div class="stat-row">
        <div class="stat"><span>مراحل مكتملة</span><strong>${count}</strong></div>
        <div class="stat"><span>المتاح</span><strong>${game.plannedStages || '—'}</strong></div>
      </div>
    </div>
    ${tabbar('home')}
  </main>`;
}
