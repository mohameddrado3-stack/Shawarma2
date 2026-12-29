/** Shared chrome: the mark, the icons, the tab bar. */

export const MARK = `<svg class="wordmark-mark" viewBox="0 0 48 48" aria-hidden="true">
  <defs>
    <linearGradient id="wmg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3E93BE"/>
      <stop offset="1" stop-color="#0B1A38"/>
    </linearGradient>
  </defs>
  <circle cx="24" cy="19.5" r="14.5" fill="url(#wmg)"/>
  <ellipse cx="24" cy="26.5" rx="12" ry="6" fill="#F0FAFF" fill-opacity=".22"/>
  <g stroke="#F4FBFF" stroke-width="1.7" stroke-linecap="round" fill="none">
    <path d="M24 19.5V9.5"/>
    <path d="M24 15.4l-3.4-2.4M24 15.4l3.4-2.4"/>
    <g transform="rotate(60 24 19.5)"><path d="M24 19.5V9.5"/><path d="M24 15.4l-3.4-2.4M24 15.4l3.4-2.4"/></g>
    <g transform="rotate(120 24 19.5)"><path d="M24 19.5V9.5"/><path d="M24 15.4l-3.4-2.4M24 15.4l3.4-2.4"/></g>
    <g transform="rotate(180 24 19.5)"><path d="M24 19.5V9.5"/><path d="M24 15.4l-3.4-2.4M24 15.4l3.4-2.4"/></g>
    <g transform="rotate(240 24 19.5)"><path d="M24 19.5V9.5"/><path d="M24 15.4l-3.4-2.4M24 15.4l3.4-2.4"/></g>
    <g transform="rotate(300 24 19.5)"><path d="M24 19.5V9.5"/><path d="M24 15.4l-3.4-2.4M24 15.4l3.4-2.4"/></g>
  </g>
  <path d="M24 15.8 25.3 18.2 27.7 19.5 25.3 20.8 24 23.2 22.7 20.8 20.3 19.5 22.7 18.2Z" fill="#FFD48A"/>
  <circle cx="24" cy="19.5" r="1.3" fill="#FFFDF5"/>
  <circle cx="24" cy="19.5" r="14.5" fill="none" stroke="#BDE9FF" stroke-opacity=".62" stroke-width="1.3"/>
  <path d="M17.6 34h12.8l2.5 3.3H15.1z" fill="#16294E"/>
</svg>`;

/** The same snow globe as the launcher icon, drawn large for the home poster. */
export const INTRO_ART = `<svg class="intro-globe" viewBox="0 0 220 220" aria-hidden="true">
  <defs>
    <linearGradient id="ig-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3E93BE"/>
      <stop offset="1" stop-color="#08142C"/>
    </linearGradient>
    <radialGradient id="ig-halo" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#5FB4DC" stop-opacity=".40"/>
      <stop offset="1" stop-color="#5FB4DC" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="110" cy="110" r="110" fill="url(#ig-halo)"/>
  <circle cx="110" cy="110" r="86" fill="url(#ig-glass)"/>
  <ellipse cx="110" cy="140" rx="70" ry="34" fill="#F0FAFF" fill-opacity=".20"/>
  <g stroke="#F4FBFF" stroke-width="6" stroke-linecap="round" fill="none" opacity=".92">
    <path d="M110 110V40"/>
    <path d="M110 74 92 62M110 74l18-12"/>
    <g transform="rotate(60 110 110)"><path d="M110 110V40"/><path d="M110 74 92 62M110 74l18-12"/></g>
    <g transform="rotate(120 110 110)"><path d="M110 110V40"/><path d="M110 74 92 62M110 74l18-12"/></g>
    <g transform="rotate(180 110 110)"><path d="M110 110V40"/><path d="M110 74 92 62M110 74l18-12"/></g>
    <g transform="rotate(240 110 110)"><path d="M110 110V40"/><path d="M110 74 92 62M110 74l18-12"/></g>
    <g transform="rotate(300 110 110)"><path d="M110 110V40"/><path d="M110 74 92 62M110 74l18-12"/></g>
  </g>
  <path d="M110 92 116 104 128 110 116 116 110 128 104 116 92 110 104 104Z" fill="#FFD48A"/>
  <circle cx="110" cy="110" r="4" fill="#FFFDF5"/>
  <circle cx="110" cy="110" r="86" fill="none" stroke="#BDE9FF" stroke-opacity=".5" stroke-width="3"/>
</svg>`;

export const ICON_HOME = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.2 12 4l8 7.2V20H4z"/></svg>`;

export const ICON_LETTER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5h17v11h-17z"/><path d="m4 7 8 6 8-6"/></svg>`;

export const ICON_GEAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v2.2M12 18.6v2.2M20.8 12h-2.2M5.4 12H3.2M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6M18.2 18.2l-1.6-1.6M7.4 7.4 5.8 5.8"/></svg>`;

export const ICON_BACK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>`;

export type TabKey = 'home' | 'letter' | 'settings';

/** Fixed bottom navigation. Every screen that is not a game carries it. */
export function tabbar(active: TabKey): string {
  const tabs: { key: TabKey; label: string; icon: string; attr: string }[] = [
    { key: 'home', label: 'العالم', icon: ICON_HOME, attr: 'data-go-home' },
    { key: 'letter', label: 'رسالة', icon: ICON_LETTER, attr: 'data-go-letter' },
    { key: 'settings', label: 'الإعدادات', icon: ICON_GEAR, attr: 'data-go-settings' },
  ];
  return `<nav class="tabbar" aria-label="التنقل">${tabs
    .map(
      (tab) =>
        `<button type="button" class="tab ${tab.key === active ? 'is-active' : ''}" ${tab.attr} aria-current="${
          tab.key === active ? 'page' : 'false'
        }">${tab.icon}<span>${tab.label}</span></button>`,
    )
    .join('')}</nav>`;
}
