import { games } from '../../data/games';
import { progress } from '../../core/progress-manager';

export function homePage(): string {
  const completed = progress.getCompletedCount();
  const baseCompleted = progress.getBaseCompletedCount();
  const baseTarget = progress.getBaseStageTargetCount();
  const bonusCompleted = Math.max(0, completed - baseCompleted);
  const gamesTouched = progress.getUnlockedCount();

  const cards = games.map(game => {
    const state = progress.getGame(game.id);
    const count = state.completedStages.length;
    return '<button class="game-card ' + game.theme + '" data-open-game="' + game.id + '" aria-label="افتح لعبة ' + game.title + '">' +
      '<span class="card-art">' + game.art + '</span>' +
      '<span class="card-copy"><strong>' + game.title + '</strong><small>' + game.subtitle + '</small>' +
      '<span class="card-progress">' + count + ' مرحلة مكتملة · ' + game.stageLabel + '</span></span>' +
      '<span class="card-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></span>' +
    '</button>';
  }).join('');

  return '<main class="app-shell modern-home">' +
    '<div class="home-glow home-glow-a" aria-hidden="true"></div>' +
    '<div class="home-glow home-glow-b" aria-hidden="true"></div>' +
    '<div class="home-content">' +
      '<header class="topbar home-topbar">' +
        '<div class="brand-mark" aria-hidden="true"><svg viewBox="0 0 64 64">' +
          '<rect x="8" y="11" width="23" height="42" rx="8" fill="#ee929b"/>' +
          '<rect x="33" y="11" width="23" height="42" rx="8" fill="#a78de0"/>' +
          '<circle cx="32" cy="32" r="5" fill="#ffffff"/>' +
        '</svg></div>' +
        '<div class="brand-copy"><p class="eyebrow">مساحة ألعابك</p><h1>شاورما</h1></div>' +
        '<span class="home-pill"><i></i> أوفلاين</span>' +
        '<button class="icon-button settings-trigger" data-go-settings aria-label="الإعدادات" title="الإعدادات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm0-6v2m0 15v2m10-9h-2m-16 0H2m17.1-7.1-1.4 1.4M6.3 17.7l-1.4 1.4m14.2 0-1.4-1.4M6.3 6.3 4.9 4.9"/></svg></button>' +
      '</header>' +
      '<section class="home-hero">' +
        '<p class="home-kicker"><span></span> لعبتين بتجربتين مختلفتين</p>' +
        '<h2>اختاري لعبتك<br><em>وابدئي المغامرة</em></h2>' +
        '<p class="home-description">كل لعبة ليها عالمها وتحدياتها. العبي براحتك، وتقدمك بيتحفظ على جهازك.</p>' +
      '</section>' +
      '<section class="games-section home-games">' +
        '<div class="section-heading"><div><p class="eyebrow">جاهزة للتجربة</p><h2>الألعاب</h2></div><span class="game-count"><b>02</b> لعبتين</span></div>' +
        '<div class="game-grid">' + cards + '</div>' +
      '</section>' +
      '<section class="progress-overview home-progress" aria-label="التقدم العام">' +
        '<div class="progress-heading"><span>تقدمك في شاورما</span><strong>' + completed + ' مرحلة مكتملة</strong></div>' +
        '<div class="overall-track"><i style="width:' + Math.min(100, baseCompleted / Math.max(1, baseTarget) * 100) + '%"></i></div>' +
        '<div class="progress-caption"><span>' + baseCompleted + ' من ' + baseTarget + ' مرحلة أساسية</span><span>' + (bonusCompleted > 0 ? '+ ' + bonusCompleted + ' مرحلة إضافية' : gamesTouched + ' من لعبتين بدأتيهم') + '</span></div>' +
      '</section>' +
      '<footer class="home-footer"><span>ألعابك وبياناتك محفوظة على الجهاز</span><span class="footer-divider"></span><span>من غير إنترنت</span></footer>' +
    '</div>' +
    '<div class="welcome-toast" id="welcome" role="status" aria-live="polite">أهلًا بيكي في شاورما!</div>' +
  '</main>';
}
