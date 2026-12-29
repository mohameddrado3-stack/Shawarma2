import { ICON_BACK } from '../shell/chrome';
import { letter, letterIsPlaceholder } from '../../data/letter';

export function letterPage(): string {
  return `<main class="letter-page">
    <header class="screen-head" style="padding-inline:0">
      <button class="back" data-go-home aria-label="رجوع">${ICON_BACK}</button>
      <span class="head-label">رسالة ليكي</span>
    </header>
    <div class="letter-sheet">
      <div class="letter-rule" aria-hidden="true"></div>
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
  </main>`;
}
