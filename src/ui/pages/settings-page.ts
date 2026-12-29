import { audio } from '../../core/audio-manager';
import { ICON_BACK, tabbar } from '../shell/chrome';

export function settingsPage(): string {
  const settings = audio.getSettings();
  const music = Math.round(settings.musicVolume * 100);
  const effects = Math.round(settings.effectsVolume * 100);

  return `<main class="screen">
    <header class="screen-head">
      <button class="back" data-go-home aria-label="رجوع">${ICON_BACK}</button>
      <span class="head-label">الإعدادات</span>
    </header>
    <div class="screen-body">
      <h1 class="page-title">الصوت</h1>
      <p class="page-note">ظبّطي المستوى اللي يريحك. بيتحفظ على الجهاز ومش بيرجع لأصله.</p>

      <div class="setting">
        <div class="setting-top">
          <span><strong>الموسيقى</strong><small>الخلفية الهادية</small></span>
          <output id="music-output">${music}%</output>
        </div>
        <input class="slider" id="music-volume" type="range" min="0" max="100" value="${music}" aria-label="مستوى الموسيقى">
      </div>

      <div class="setting">
        <div class="setting-top">
          <span><strong>المؤثرات</strong><small>النقرات وأصوات الألعاب</small></span>
          <output id="effects-output">${effects}%</output>
        </div>
        <input class="slider" id="effects-volume" type="range" min="0" max="100" value="${effects}" aria-label="مستوى المؤثرات">
      </div>

      <div class="actions" style="margin-top:24px">
        <button class="action ${settings.muted ? '' : 'action--primary'}" id="mute-toggle" aria-pressed="${settings.muted}">
          <span>${settings.muted ? 'رجّعي الصوت' : 'اكتمي كل الأصوات'}</span>
        </button>
      </div>

      <div class="offline-line"><i aria-hidden="true"></i><span>كل حاجة شغالة من غير إنترنت</span></div>
      <p class="foot-note">تقدمك ورسوماتك محفوظين على نفس الجهاز، ومش بيتزامنوا مع أي حاجة تانية.</p>
    </div>
    ${tabbar('settings')}
  </main>`;
}
