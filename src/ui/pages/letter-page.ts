import { ICON_BACK, tabbar } from '../shell/chrome';
import { letter, letterIsPlaceholder } from '../../data/letter';

export function letterPage(): string {
  return `<main class="screen screen-enter has-tabs letter-page">
    <header class="screen-head">
      <button class="back" data-go-home aria-label="رجوع">${ICON_BACK}</button>
      <span class="head-label">رسالة ليكي</span>
    </header>
    <div class="screen-body letter-sheet">
      <h1 class="letter-name">${letter.opening}</h1>
      <div class="letter-body">
        ${letter.paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('')}
      </div>
      <div class="letter-sign">
        <span>${letter.closing}</span>
        <strong>${letter.signature}</strong>
      </div>
      ${letterIsPlaceholder ? '<p class="letter-draft">نسخة مؤقتة — الكلام ده محتاج يتكتب بكلمات محمد نفسه قبل ما توصلك.</p>' : ''}
    </div>
    ${tabbar('letter')}
  </main>`;
}
