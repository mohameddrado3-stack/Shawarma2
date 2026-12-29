import { games } from '../../data/games';
import { progress } from '../../core/progress-manager';
import { countdownTo, newYearMoment } from '../../core/season';

/** One ticker for the whole app; it clears itself as soon as the home screen leaves the DOM. */
let countdownTimer = 0;

function countdownMarkup(): string {
  return '<div id="countdown-slot"></div>';
}

function paintCountdown(slot: HTMLElement): void {
  const target = newYearMoment();
  if (!target) {
    slot.innerHTML =
      '<div class="countdown is-now">' +
      '<span class="countdown-dot"></span>' +
      '<span class="countdown-value">كل سنة وانتي طيبة يا منوش</span>' +
      '</div>';
    return;
  }
  const state = countdownTo(target);
  slot.innerHTML =
    '<div class="countdown">' +
    '<span class="countdown-dot"></span>' +
    `<span class="countdown-label">${state.label}</span>` +
    `<span class="countdown-value">${state.value}</span>` +
    '</div>';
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

export function homePage(): string {
  const completed = progress.getCompletedCount();
  const baseCompleted = progress.getBaseCompletedCount();
  const baseTarget = progress.getBaseStageTargetCount();
  const bonusCompleted = Math.max(0, completed - baseCompleted);
  const gamesTouched = progress.getUnlockedCount();

  const cards = games
    .map((game) => {
      const state = progress.getGame(game.id);
      const count = state.completedStages.length;
      return (
        '<button class="game-card ' + game.theme + '" data-open-game="' + game.id + '" aria-label="افتح لعبة ' + game.title + '">' +
        '<span class="card-art">' + game.art + '</span>' +
        '<span class="card-copy"><strong>' + game.title + '</strong><small>' + game.subtitle + '</small>' +
        '<span class="card-progress">' + count + ' مرحلة مكتملة · ' + game.stageLabel + '</span></span>' +
        '<span class="card-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span>' +
        '</button>'
      );
    })
    .join('');

  const html =
    '<main class="app-shell modern-home">' +
    '<div class="home-glow home-glow-a" aria-hidden="true"></div>' +
    '<div class="home-glow home-glow-b" aria-hidden="true"></div>' +
    '<div class="home-content">' +
      '<header class="topbar home-topbar">' +
        '<div class="brand-mark" aria-hidden="true"><svg viewBox="0 0 64 64">' +
          '<circle cx="32" cy="32" r="21" fill="none" stroke="#cfeaff" stroke-width="2" opacity=".85"/>' +
          '<path d="M32 11v42M13.8 21.5l36.4 21M13.8 42.5l36.4-21" stroke="#9ed8f5" stroke-width="1.6" opacity=".6"/>' +
          '<circle cx="32" cy="32" r="5.5" fill="#fbdfa2"/>' +
        '</svg></div>' +
        '<div class="brand-copy"><p class="eyebrow">هدية رأس السنة</p><h1>شاورما</h1></div>' +
        '<span class="home-pill"><i></i> أوفلاين</span>' +
        '<button class="icon-button settings-trigger" data-go-settings aria-label="الإعدادات" title="الإعدادات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm0-6v2m0 15v2m10-9h-2m-16 0H2m17.1-7.1-1.4 1.4M6.3 17.7l-1.4 1.4m14.2 0-1.4-1.4M6.3 6.3 4.9 4.9"/></svg></button>' +
      '</header>' +
      '<section class="home-hero">' +
        '<p class="home-kicker"><span></span> عالم تلج صغير، معمول عشانك</p>' +
        '<h2>كل سنة وانتي طيبة<br><em>يا منوش</em></h2>' +
        countdownMarkup() +
        '<p class="home-description">جوه العالم ده لعبتين، كل واحدة على مزاج مختلف: واحدة للرسم وواحدة للذاكرة. خدي راحتك، وتقدمك بيتحفظ على جهازك.</p>' +
      '</section>' +
      '<section class="games-section home-games">' +
        '<div class="section-heading"><div><p class="eyebrow">اختاري على مزاجك</p><h2>الألعاب</h2></div><span class="game-count"><b>0' + games.length + '</b> ألعاب</span></div>' +
        '<div class="game-grid">' + cards + '</div>' +
      '</section>' +
      '<section class="progress-overview home-progress" aria-label="التقدم العام">' +
        '<div class="progress-heading"><span>تقدمك في شاورما</span><strong>' + completed + ' مرحلة مكتملة</strong></div>' +
        '<div class="overall-track"><i style="width:' + Math.min(100, (baseCompleted / Math.max(1, baseTarget)) * 100) + '%"></i></div>' +
        '<div class="progress-caption"><span>' + baseCompleted + ' من ' + baseTarget + ' مرحلة أساسية</span><span>' + (bonusCompleted > 0 ? '+ ' + bonusCompleted + ' مرحلة إضافية' : gamesTouched + ' من ' + games.length + ' بدأتيهم') + '</span></div>' +
      '</section>' +
      '<footer class="home-footer"><span>ألعابك وبياناتك محفوظة على الجهاز</span><span class="footer-divider"></span><span>من غير إنترنت</span></footer>' +
    '</div>' +
    '<div class="welcome-toast" id="welcome" role="status" aria-live="polite">أهلاً بيكي يا منوش ❄️ نورتي عالمك</div>' +
    '</main>';

  return html;
}
