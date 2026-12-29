import { audio } from '../../core/audio-manager';

export function settingsPage(): string {
  const settings = audio.getSettings();
  const music = Math.round(settings.musicVolume * 100);
  const effects = Math.round(settings.effectsVolume * 100);
  return `<main class="subpage settings-page">
    <header class="subpage-header"><button class="icon-button home-button" data-go-home aria-label="الرئيسية"><svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg></button><span class="eyebrow">شاورما / الإعدادات</span><span></span></header>
    <section class="settings-card">
      <p class="eyebrow">ظبّطي التجربة براحتك</p><h1>الإعدادات</h1><p class="settings-note">ظبّطي الصوت بالطريقة اللي تريحك.</p>
      <label class="setting-row"><span><strong>الموسيقى</strong><small>مستوى صوت الموسيقى الخلفية</small></span><output id="music-output">${music}%</output></label>
      <input class="volume-slider" id="music-volume" type="range" min="0" max="100" value="${music}" aria-label="مستوى الموسيقى">
      <label class="setting-row"><span><strong>المؤثرات</strong><small>النقرات وحركات الألعاب</small></span><output id="effects-output">${effects}%</output></label>
      <input class="volume-slider" id="effects-volume" type="range" min="0" max="100" value="${effects}" aria-label="مستوى المؤثرات">
      <button class="mute-button ${settings.muted ? 'is-muted' : ''}" id="mute-toggle" aria-pressed="${settings.muted}">${settings.muted ? 'تشغيل الصوت' : 'كتم كل الأصوات'}</button>
      <div class="settings-divider"></div>
      <div class="offline-badge"><span class="status-dot"></span><span><strong>أوفلاين</strong><small>تقدمك محفوظ على نفس الجهاز.</small></span></div>
      <p class="settings-footnote">تفضيلات الصوت دي بتتحفظ على جهازك.</p>
    </section>
  </main>`;
}