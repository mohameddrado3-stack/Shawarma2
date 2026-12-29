import { games } from '../../data/games';
import { progress } from '../../core/progress-manager';
import { countdownTo, newYearMoment } from '../../core/season';
import { INTRO_ART, MARK, tabbar } from './chrome';

/** One ticker for the app; it clears itself as soon as the home screen leaves the DOM. */
let countdownTimer = 0;

function paintCountdown(slot: HTMLElement): void {
  const target = newYearMoment();
  if (!target) {
    slot.innerHTML = '<div class="countdown is-now"><span class="countdown-label">رأس السنة</span><span class="countdown-value">كل سنة وانتي طيبة يا منوش</span></div>';
    return;
  }
  const state = countdownTo(target);
  slot.innerHTML = `<div class="countdown"><span class="countdown-label">${state.label}</span><span class="countdown-value">${state.value}</span></div>`;
}

export function startHomeCountdown(): void {
  window.clearInterval(countdownTimer);
  const paint = (): void => {
    const slot = document.getElementById('countdown-slot');
    if (!slot) {
      window.clearInterval(countdownTimer);
      return;
    }
    paintCountdown(slot);
  };
  paint();
  countdownTimer = window.setInterval(paint, 1000);
}

function gamePanel(id: string, order: number): string {
  const game = games.find((item) => item.id === id);
  if (!game) return '';
  const state = progress.getGame(game.id);
  const done = state.completedStages.length;
  const total = game.plannedStages ?? 0;
  const pct = total > 0 ? Math.min(100, (done / total) * 100) : 0;

  return `<section class="panel panel-game" style="--tint:${game.theme === 'theme-rose' ? '#FF9EC0' : '#7FD3F5'}">
    <span class="game-index" aria-hidden="true">${String(order).padStart(2, '0')}</span>
    <div class="game-bleed" aria-hidden="true">${game.art}</div>
    <div class="game-foot">
      <p class="game-kicker">${game.subtitle}</p>
      <h2 class="game-title">${game.title}</h2>
      <p class="game-sub">${game.description}</p>
      <div class="game-meter">
        <span>${done} مكتملة</span>
        <span class="bar"><i style="width:${pct}%"></i></span>
        <span>${total || '—'}</span>
      </div>
      <button type="button" class="game-cta" data-open-game="${game.id}">
        <span>ادخلي اللعبة</span><b aria-hidden="true">←</b>
      </button>
    </div>
  </section>`;
}

export function homePage(): string {
  const completed = progress.getCompletedCount();
  const baseTarget = progress.getBaseStageTargetCount();

  return `<div class="world" id="world">
    <section class="panel panel-intro">
      <div class="intro-bar">
        <div class="wordmark">${MARK}<span>شاورما</span></div>
        <span class="intro-season">هدية رأس السنة</span>
      </div>
      <div class="intro-main">
        <p class="intro-hello">عالم صغير، معمول عشانك إنتي</p>
        <h1 class="display"><span class="line">كل سنة وانتي طيبة</span><em>يا منوش</em></h1>
        <div id="countdown-slot"></div>
        <p class="intro-note">جوه العالم ده لعبتين، واحدة للرسم وواحدة للذاكرة. كل حاجة بتتحفظ على جهازك، وكل حاجة بتشتغل من غير إنترنت.</p>
        <div class="intro-hint">
          <span>انزلي تحت</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5 12 15.5 18 9.5"/></svg>
        </div>
      </div>
      <div class="intro-art" aria-hidden="true">${INTRO_ART}</div>
    </section>

    ${gamePanel('art-studio', 1)}
    ${gamePanel('memory-garden', 2)}

    <section class="panel panel-letter">
      <button type="button" class="letter-open" data-go-letter>
        <small>قبل ما تلعبي</small>
        <strong>فيه كلمتين<br>مكتوبين لك</strong>
        <p>حاجة صغيرة على جنب، تفتحيها وقت ما تحبي.</p>
        <span>افتحي الرسالة ←</span>
      </button>
    </section>

    <div class="welcome-toast" id="welcome" role="status" aria-live="polite">أهلاً بيكي يا منوش ❄️</div>
    ${tabbar('home')}
  </div>`;
}

export function homeProgressLabel(): string {
  return `${progress.getCompletedCount()} من ${progress.getBaseStageTargetCount()} مرحلة`;
}
