/** Shared chrome: the mark, the icons, the tab bar.
 *
 *  Objects in the v2 system are line art at 1.4px, white at 10-16% opacity, used
 *  as a watermark. Filled illustration belongs to the launcher icon and splash
 *  only, so every in-app object here is drawn as an outline.
 */

/** The snow globe, drawn as line art for the boot screen. */
export const MARK = `<svg class="boot-mark" viewBox="0 0 200 200" aria-hidden="true" fill="none"
  stroke="rgba(255,255,255,.30)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="100" cy="100" r="84"/>
  <ellipse cx="100" cy="130" rx="66" ry="27"/>
  <g>
    <path d="M100 100V32"/><path d="M100 62 82 50M100 62l18-12"/>
    <path d="M100 100V32" transform="rotate(60 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(60 100 100)"/>
    <path d="M100 100V32" transform="rotate(120 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(120 100 100)"/>
    <path d="M100 100V32" transform="rotate(180 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(180 100 100)"/>
    <path d="M100 100V32" transform="rotate(240 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(240 100 100)"/>
    <path d="M100 100V32" transform="rotate(300 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(300 100 100)"/>
  </g>
</svg>`;

/** The same globe, smaller, as the home watermark. */
export const GLOBE = `<svg viewBox="0 0 200 200" aria-hidden="true">
  <circle cx="100" cy="100" r="84"/>
  <ellipse cx="100" cy="130" rx="66" ry="27"/>
  <g class="arms">
    <path d="M100 100V32"/><path d="M100 62 82 50M100 62l18-12"/>
    <path d="M100 100V32" transform="rotate(60 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(60 100 100)"/>
    <path d="M100 100V32" transform="rotate(120 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(120 100 100)"/>
    <path d="M100 100V32" transform="rotate(180 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(180 100 100)"/>
    <path d="M100 100V32" transform="rotate(240 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(240 100 100)"/>
    <path d="M100 100V32" transform="rotate(300 100 100)"/><path d="M100 62 82 50M100 62l18-12" transform="rotate(300 100 100)"/>
  </g>
</svg>`;

/** Art studio: a palette and a brush, in line. */
export const ART_LINE = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <path d="M60 14c26 0 44 17 44 38 0 15-12 22-24 22H66c-7 0-11 5-11 11 0 9-7 21-22 21C17 106 8 88 8 66 8 36 32 14 60 14Z"/>
  <circle cx="35" cy="52" r="6"/><circle cx="55" cy="34" r="6"/><circle cx="78" cy="44" r="6"/>
  <path d="M86 64 106 36"/><path d="M104 32l12-4-4 12Z"/>
</svg>`;

/** Memory garden: two cards and a heart, in line. */
export const MEMORY_LINE = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <rect x="12" y="26" width="44" height="62" rx="8" transform="rotate(-9 34 57)"/>
  <rect x="62" y="30" width="44" height="62" rx="8" transform="rotate(9 84 61)"/>
  <path d="M59 74c-9-11-18 3 0 15 18-12 9-26 0-15Z"/>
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
