import type { GameInfo } from '../../data/games';
import { GAME_STAGE_LIMITS } from '../../data/game-limits';
import { getMemoryBestStarsByMode } from '../../games/memory-garden/record-store';
import { progress } from '../../core/progress-manager';
import type { MemoryMode } from '../../games/memory-garden/types';
import { ICON_BACK, tabbar } from '../shell/chrome';

export const STAGE_PAGE_SIZE = 100;
export interface StagePageBounds { page: number; totalPages: number; startStage: number; endStage: number; }

export function getStagePageBounds(totalStages: number, requestedPage: number): StagePageBounds {
  const safeTotal = Number.isSafeInteger(totalStages) ? Math.max(0, totalStages) : 0;
  const totalPages = Math.max(1, Math.ceil(safeTotal / STAGE_PAGE_SIZE));
  const page = Number.isSafeInteger(requestedPage) ? Math.max(0, Math.min(totalPages - 1, requestedPage)) : 0;
  const startStage = safeTotal === 0 ? 0 : page * STAGE_PAGE_SIZE + 1;
  const endStage = safeTotal === 0 ? 0 : Math.min(safeTotal, startStage + STAGE_PAGE_SIZE - 1);
  return { page, totalPages, startStage, endStage };
}

function getGameStageCount(game: GameInfo, unlockedStage: number): number {
  return game.id === 'memory-garden'
    ? Math.min(GAME_STAGE_LIMITS['memory-garden'], Math.max(18, unlockedStage))
    : game.plannedStages ?? 0;
}

export function stagesPage(game: GameInfo, mode: MemoryMode = 'normal', requestedPage = 0): string {
  const state = progress.getGame(game.id);
  const stageCount = getGameStageCount(game, state.unlockedStage);
  const bounds = getStagePageBounds(stageCount, requestedPage);
  const bestStarsByMode = game.id === 'memory-garden' ? getMemoryBestStarsByMode(mode) : null;

  const tiles = stageCount
    ? Array.from({ length: bounds.endStage - bounds.startStage + 1 }, (_, index) => {
        const n = bounds.startStage + index;
        const complete = state.completedStages.includes(n);
        const unlocked = n <= state.unlockedStage;
        const stars = bestStarsByMode?.[String(n)] ?? state.bestStars[String(n)] ?? 0;
        const classes = `stage-tile ${complete ? 'is-complete' : ''} ${unlocked ? 'is-open' : 'is-locked'}`;
        const label = complete ? '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars)) : '';
        if (game.id === 'memory-garden') {
          return `<button type="button" class="${classes}" data-play-memory-stage="${n}" data-memory-mode="${mode}" ${unlocked ? '' : 'disabled'} aria-label="${unlocked ? 'ابدئي' : 'مقفولة'} مرحلة ${n}">
            <span class="stage-number">${n}</span><span class="stage-stars">${label}</span>
          </button>`;
        }
        return `<div class="${classes}" aria-label="مرحلة ${n}"><span class="stage-number">${n}</span><span class="stage-stars">${label}</span></div>`;
      }).join('')
    : '<div class="stage-note">مفيش مراحل متاحة دلوقتي.</div>';

  const pager = bounds.totalPages > 1
    ? `<nav class="pager" aria-label="التنقل بين الصفحات">
        <button type="button" data-stage-page="${bounds.page - 1}" data-stage-game="${game.id}" data-stage-mode="${mode}" ${bounds.page === 0 ? 'disabled' : ''}>السابق</button>
        <span>${bounds.startStage}–${bounds.endStage} من ${stageCount}</span>
        <button type="button" data-stage-page="${bounds.page + 1}" data-stage-game="${game.id}" data-stage-mode="${mode}" ${bounds.page >= bounds.totalPages - 1 ? 'disabled' : ''}>التالي</button>
      </nav>`
    : '';

  const modes = game.id === 'memory-garden'
    ? `<div class="mode-row">
        <button type="button" class="mode ${mode === 'normal' ? 'is-on' : ''}" data-memory-mode-select="normal">من غير وقت</button>
        <button type="button" class="mode ${mode === 'timed' ? 'is-on' : ''}" data-memory-mode-select="timed">تحدي الوقت</button>
      </div>`
    : '';

  const note = game.id === 'memory-garden'
    ? 'أول 18 مرحلة بيزيدوا في عدد الأزواج لحد 24 بطاقة. بعد كده بتكمّلي بترتيبات جديدة.'
    : 'تحديات الرسم جوه الاستوديو، وتقدري تفتحيها من صفحة اللعبة.';

  return `<main class="screen screen-enter has-tabs">
    <header class="screen-head">
      <button class="back" data-go-home aria-label="رجوع">${ICON_BACK}</button>
      <span class="head-label">${game.title}</span>
      <span class="head-count">${stageCount} مرحلة</span>
    </header>
    <div class="screen-body">
      <h1 class="page-title">المراحل</h1>
      <p class="page-note">${game.id === 'memory-garden' ? 'كل مرحلة بتفتح اللي بعدها. تقدري ترجعي لأي مرحلة خلصتيها وقت ما تحبي.' : 'اختاري مرحلة من الاستوديو.'}</p>
      ${modes}
      <div class="stage-grid">${tiles}</div>
      ${pager}
      <p class="foot-note">${note}</p>
    </div>
    ${tabbar('home')}
  </main>`;
}
