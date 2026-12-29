import type { GameInfo } from '../../data/games';
import { GAME_STAGE_LIMITS } from '../../data/game-limits';
import { getMemoryBestStarsByMode } from '../../games/memory-garden/record-store';
import { progress } from '../../core/progress-manager';
import type { MemoryMode } from '../../games/memory-garden/types';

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
        if (game.id === 'memory-garden') {
          return `<button type="button" class="${classes}" data-play-memory-stage="${n}" data-memory-mode="${mode}" ${unlocked ? '' : 'disabled'} aria-label="${unlocked ? 'ابدئي' : 'مقفولة'} مرحلة ${n}">
            <span class="stage-number">${n}</span><span class="stage-stars">${complete ? '★'.repeat(stars) + '☆'.repeat(3-stars) : unlocked ? 'ابدئي' : 'مقفولة'}</span>
          </button>`;
        }
        return `<div class="${classes}" aria-label="مرحلة ${n}"><span class="stage-number">${n}</span><span class="stage-stars">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</span></div>`;
      }).join('')
    : '<div class="stage-note">مفيش مراحل متاحة دلوقتي.</div>';

  const totalLabel = game.id === 'memory-garden' ? '18+ مرحلة' : game.plannedStages ? game.plannedStages + ' مرحلة' : 'تحديات';
  const note = game.id === 'memory-garden'
    ? 'أول 18 مرحلة بتزوّد عدد الأزواج تدريجيًا لحد 24 بطاقة. بعد كده بتكمّلي بمستويات جديدة وترتيبات مختلفة.'
    : 'تحديات الرسم موجودة جوه الاستوديو، وتقدري تفتحيها من صفحة اللعبة.';
  const pagination = bounds.totalPages > 1
    ? `<nav class="stage-pagination" aria-label="التنقل بين صفحات المراحل">
        <button type="button" data-stage-page="${bounds.page - 1}" data-stage-game="${game.id}" data-stage-mode="${mode}" ${bounds.page === 0 ? 'disabled' : ''}>السابق</button>
        <span>صفحة ${bounds.page + 1} من ${bounds.totalPages}<small>المراحل ${bounds.startStage}–${bounds.endStage}</small></span>
        <button type="button" data-stage-page="${bounds.page + 1}" data-stage-game="${game.id}" data-stage-mode="${mode}" ${bounds.page >= bounds.totalPages - 1 ? 'disabled' : ''}>التالي</button>
      </nav>`
    : '';

  return `<main class="subpage stages-page">
    <header class="subpage-header"><button class="icon-button home-button" data-go-home aria-label="الرئيسية"><svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg></button><span class="eyebrow">${game.title}</span><span class="stage-total">${totalLabel}</span></header>
    <section class="stages-heading"><p class="eyebrow">تقدّمك</p><h1>المراحل</h1><p>${game.id === 'memory-garden' ? mode === 'timed' ? 'وضع تحدي الوقت.' : 'وضع اللعب الهادي من غير وقت.' : 'تحديات الرسم اللي تقدري تكمّليها من الاستوديو.'}</p></section>
    <section class="stage-grid">${tiles}</section>
    ${pagination}
    <p class="stage-footer">${note}</p>
  </main>`;
}
