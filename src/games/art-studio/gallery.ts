import { projects, type ProjectSummary } from './project-manager';

const thumbnailUrls = new Set<string>();

function releaseThumbnailUrls(): void {
  thumbnailUrls.forEach(url => URL.revokeObjectURL(url));
  thumbnailUrls.clear();
}

export interface GalleryActions {
  onOpen: (id: string) => void;
  onBack: () => void;
  onNew: () => void;
  isCurrent?: () => boolean;
}

export async function renderGallery(container: HTMLElement, actions: GalleryActions): Promise<void> {
  releaseThumbnailUrls();
  container.innerHTML = `
    <main class="art-gallery-screen">
      <header class="art-gallery-header">
        <button class="art-icon-button" data-gallery-back aria-label="الرئيسية">⌂</button>
        <div><span class="art-eyebrow">استوديو الرسم</span><h1>معرض رسوماتك</h1></div>
        <button class="art-primary-small" data-gallery-new>رسمة جديدة</button>
      </header>
      <div class="art-gallery-content">
        <p class="art-muted" data-gallery-status>بنفتح المعرض...</p>
        <div class="art-gallery-grid" data-gallery-grid></div>
      </div>
    </main>`;

  container.querySelector('[data-gallery-back]')?.addEventListener('click', actions.onBack);
  container.querySelector('[data-gallery-new]')?.addEventListener('click', actions.onNew);

  const status = container.querySelector<HTMLElement>('[data-gallery-status]');
  const grid = container.querySelector<HTMLElement>('[data-gallery-grid]');
  if (!grid || !status) return;

  try {
    const records = await projects.listProjects();
    if (actions.isCurrent && !actions.isCurrent()) return;
    status.textContent = records.length
      ? `عندك ${records.length} رسمة محفوظة`
      : 'لسه مفيش رسومات محفوظة. ابدئي أول رسمة ليكي.';
    if (records.length === 0) {
      grid.innerHTML = '<div class="art-gallery-empty"><span class="empty-art-mark">✦</span><strong>المكان مستني أول رسمة</strong><small>أي رسمة تحفظيها هتظهر هنا.</small><button class="art-primary-button" data-empty-new>ابدئي رسمة جديدة</button></div>';
      grid.querySelector('[data-empty-new]')?.addEventListener('click', actions.onNew);
      return;
    }

    grid.innerHTML = records.map(record => galleryCard(record)).join('');
    records.forEach(record => {
      const card = [...grid.querySelectorAll<HTMLElement>('[data-project-id]')]
        .find(element => element.dataset.projectId === record.id);
      const image = card?.querySelector<HTMLImageElement>('.art-gallery-thumb');
      if (image) {
        const thumbnailUrl = URL.createObjectURL(record.thumbnail);
        thumbnailUrls.add(thumbnailUrl);
        image.src = thumbnailUrl;
        const release = (): void => {
          URL.revokeObjectURL(thumbnailUrl);
          thumbnailUrls.delete(thumbnailUrl);
        };
        image.addEventListener('load', release, { once: true });
        image.addEventListener('error', release, { once: true });
      }
      card?.querySelector('[data-project-open]')?.addEventListener('click', () => actions.onOpen(record.id));
      card?.querySelector('[data-project-delete]')?.addEventListener('click', async () => {
        const confirmed = window.confirm(`تمسحي رسمة "${record.name}"؟`);
        if (!confirmed) return;
        try {
          await projects.deleteProject(record.id);
          if (actions.isCurrent && !actions.isCurrent()) return;
          await renderGallery(container, actions);
        } catch {
          if (status) status.textContent = 'حصلت مشكلة وإحنا بنمسح الرسمة. جرّبي تاني.';
        }
      });
    });
  } catch {
    if (actions.isCurrent && !actions.isCurrent()) return;
    status.textContent = 'مش قادرين نفتح المعرض دلوقتي. اتأكدي إن التخزين متاح.';
  }
}

function galleryCard(record: ProjectSummary): string {
  const updated = new Date(record.updatedAt).toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  return `<article class="art-gallery-card" data-project-id="${record.id}">
    <button class="art-gallery-open" data-project-open aria-label="افتحي ${escapeHtml(record.name)}">
      <img class="art-gallery-thumb" alt="" />
      <span class="art-gallery-title">${escapeHtml(record.name)}</span>
      <small>${record.width} × ${record.height} · آخر تعديل ${updated}</small>
    </button>
    <button class="art-delete-button" data-project-delete aria-label="احذفي الرسمة">حذف</button>
  </article>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character] ?? character);
}
