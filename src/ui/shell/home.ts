import { games } from '../../data/games';
import { progress } from '../../core/progress-manager';
import { newYearMoment } from '../../core/season';
import { ART_LINE, GLOBE, MEMORY_LINE, tabbar } from './chrome';

/** One ticker for the app; it clears itself as soon as the home screen leaves the DOM. */
let countdownTimer = 0;

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function unit(value: number, label: string): string {
  return `<div class="unit"><b>${value}</b><small>${label}</small></div>`;
}

/** The clock is three numbers with their labels, separated by hairline dots. */
function paintCountdown(slot: HTMLElement): void {
  const target = newYearMoment();
  if (!target) {
    slot.innerHTML = `<div class="clock is-now">
      <p class="clock-label">رأس السنة</p>
      <div class="units">${unit(0, 'كل سنة وانتي طيبة يا منوش')}</div>
    </div>`;
    return;
  }
  const total = Math.max(0, Math.floor((target.getTime() - Date.now()) / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  let parts: string[];
  if (days >= 1) parts = [unit(days, 'يوم'), unit(hours, 'ساعة'), unit(minutes, 'دقيقة')];
  else if (hours >= 1) parts = [unit(hours, 'ساعة'), unit(minutes, 'دقيقة'), unit(seconds, 'ثانية')];
  else parts = [unit(minutes, 'دقيقة'), unit(seconds, 'ثانية')];

  slot.innerHTML = `<div class="clock">
    <p class="clock-label">فاضل على رأس السنة</p>
    <div class="units">${parts.join('<span class="sep" aria-hidden="true"></span>')}</div>
  </div>`;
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

function heroDate(): string {
  const target = newYearMoment();
  if (!target) return 'كل سنة وانتي طيبة';
  return `${target.getDate()} ${MONTHS[target.getMonth()]} ${target.getFullYear()}`;
}

function gamePoster(id: string, order: number): string {
  const game = games.find((item) => item.id === id);
  if (!game) return '';
  const state = progress.getGame(game.id);
  const done = state.completedStages.length;
  const total = game.plannedStages ?? 0;
  const pct = total > 0 ? Math.min(100, (done / total) * 100) : 0;
  const art = game.id === 'art-studio' ? ART_LINE : MEMORY_LINE;

  return `<section class="poster">
    <span class="poster-index" aria-hidden="true">${String(order).padStart(2, '0')}</span>
    <div class="poster-art" aria-hidden="true">${art}</div>
    <p class="poster-kicker">${game.subtitle}</p>
    <h2 class="poster-title">${game.title}</h2>
    <p class="poster-sub">${game.description}</p>
    <div class="meter">
      <span>${done} مكتملة</span>
      <span class="track" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <span>${total || '—'}</span>
    </div>
    <button type="button" class="poster-cta" data-open-game="${game.id}">
      <span>ادخلي اللعبة</span><b aria-hidden="true">←</b>
    </button>
  </section>`;
}

export function homePage(): string {
  return `<div class="world" id="world">
    <section class="hero-panel">
      <div class="bar">
        <span class="brand">شاورما</span>
        <span class="chip">هدية رأس السنة</span>
      </div>
      <div class="head">
        <p class="date">${heroDate()}</p>
        <h1 class="display"><span>كل سنة</span><span>وانتي طيبة</span><em>يا منوش</em></h1>
      </div>
      <div id="countdown-slot"></div>
      <div class="object" aria-hidden="true">${GLOBE}</div>
      <div class="actions">
        <button type="button" class="btn btn--primary" data-scroll-games>افتحي هديتك</button>
        <button type="button" class="btn btn--soft" data-go-letter>الكلام اللي كتبته لك</button>
      </div>
      <p class="foot">بتشتغل من غير إنترنت · كل حاجة محفوظة على جهازك</p>
    </section>

    ${gamePoster('art-studio', 1)}
    ${gamePoster('memory-garden', 2)}

    <section class="letter-teaser">
      <small>قبل ما تلعبي</small>
      <strong>فيه كلمتين<br>مكتوبين لك</strong>
      <p>حاجة صغيرة على جنب، تفتحيها وقت ما تحبي.</p>
      <button type="button" data-go-letter>افتحي الرسالة ←</button>
    </section>

    ${tabbar('home')}
  </div>`;
}

export function homeProgressLabel(): string {
  return `${progress.getCompletedCount()} من ${progress.getBaseStageTargetCount()} مرحلة`;
}
