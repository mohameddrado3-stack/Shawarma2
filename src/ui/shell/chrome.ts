/** Shared chrome: the mark, the icons, the tab bar. */

export const MARK = `<svg class="wordmark-mark" viewBox="0 0 48 48" aria-hidden="true">
  <defs>
    <linearGradient id="wmg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3E93BE"/>
      <stop offset="1" stop-color="#0B1A38"/>
    </linearGradient>
  </defs>
  <circle cx="24" cy="21" r="15" fill="url(#wmg)" stroke="#9ED8F5" stroke-opacity=".55" stroke-width="1.4"/>
  <g stroke="#F2FAFF" stroke-width="1.9" stroke-linecap="round">
    <path d="M24 21V9"/>
    <path d="M24 21l-8-4.6M24 21l8-4.6"/>
    <path d="M24 21l-8 4.6M24 21l8 4.6"/>
    <path d="M24 21v12"/>
  </g>
  <circle cx="24" cy="21" r="2.6" fill="#FFD48A"/>
  <path d="M17 40h14l3 4H14z" fill="#16294E"/>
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
