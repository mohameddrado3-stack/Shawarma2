import './styles/art-studio.css';
import { audio } from '../../core/audio-manager';
import { storage } from '../../core/storage';
import { progress } from '../../core/progress-manager';
import { showToast } from '../../ui/notifications/toast';
import { defaultBrushSettings, restoreBrushSettings } from './brush-tools';
import { CanvasControls } from './canvas-controls';
import { ART_PALETTE, pointToColorWheel } from './color-picker';
import { ArtChallenges, hasCompleteChallengeChecklist, type ArtChallenge } from './challenges';
import { DrawingEngine } from './drawing-engine';
import { renderGallery } from './gallery';
import { canvasToBlob, LayersManager } from './layers-manager';
import { isSafeImageDimensions, isSupportedImageFile } from './image-import';
import { projects } from './project-manager';
import {
  CANVAS_PRESETS,
  MAX_CANVAS_DIMENSION,
  MIN_CANVAS_DIMENSION,
  type ArtPoint,
  type ArtTool,
  type BrushSettings,
  type CanvasPreset,
  type SavedArtProject,
  type ShapeTool
} from './types';

type ToolButton = { id: ArtTool; label: string; glyph: string; hint: string };
const TOOLS: ToolButton[] = [
  { id: 'pencil', label: 'قلم', glyph: '✎', hint: 'قلم رصاص' },
  { id: 'soft-brush', label: 'ناعمة', glyph: '◌', hint: 'فرشاة ناعمة' },
  { id: 'thick-brush', label: 'عريضة', glyph: '▰', hint: 'فرشاة سميكة' },
  { id: 'marker', label: 'ماركر', glyph: '▰', hint: 'قلم ماركر شفاف' },
  { id: 'airbrush', label: 'بخاخ', glyph: '◉', hint: 'فرشاة بخاخ ناعمة' },
  { id: 'eraser', label: 'ممحاة', glyph: '▱', hint: 'ممحاة' },
  { id: 'fill', label: 'ملء', glyph: '◧', hint: 'ملء المساحات' },
  { id: 'eyedropper', label: 'لون', glyph: '⌖', hint: 'منتقي لون' },
  { id: 'line', label: 'خط', glyph: '╱', hint: 'خط مستقيم' },
  { id: 'rectangle', label: 'مربع', glyph: '□', hint: 'مستطيل' },
  { id: 'ellipse', label: 'دائرة', glyph: '○', hint: 'شكل بيضاوي' },
  { id: 'gradient', label: 'تدرّج', glyph: '◢', hint: 'تدرّج لوني من اللون المحدد إلى الشفاف' },
  { id: 'text', label: 'نص', glyph: 'T', hint: 'كتابة نص على اللوحة' }
];
const SHAPE_TOOLS: ShapeTool[] = ['line', 'rectangle', 'ellipse', 'gradient'];
const BRUSH_TOOLS: BrushSettings['tool'][] = ['pencil', 'soft-brush', 'thick-brush', 'marker', 'airbrush', 'eraser'];

export class ArtStudio {
  private layers = new LayersManager(960, 1280);
  private engine: DrawingEngine | null = null;
  private controls: CanvasControls | null = null;
  private brush = restoreBrushSettings(storage.get<unknown>('art-studio:brush-settings', null));
  private selectedTool: ArtTool = this.brush.tool;
  private activePointerId: number | null = null;
  private activeGesture: 'stroke' | 'shape' | null = null;
  private suppressDrawing = false;
  private projectId: string | undefined;
  private projectName = 'رسمة جديدة';
  private createdAt = Date.now();
  private dirty = false;
  private editVersion = 0;
  private saveTimer = 0;
  private brushSettingsTimer = 0;
  private savePromise: Promise<void> | null = null;
  private destroyed = false;
  private paused = false;
  private viewVersion = 0;
  private readonly challenges = new ArtChallenges();
  private activeChallenge: ArtChallenge | null = null;
  private drawingRevision = 0;
  private challengeStartRevision = 0;
  private challengeChecklistChecked = new Set<number>();

  constructor(
    private readonly root: HTMLElement,
    private readonly onHome: () => void
  ) {}

  mount(openGallery = false): void {
    this.renderEditor();
    if (openGallery) void this.openGallery();
  }

  openChallenges(): void {
    this.renderChallengeList();
  }

  async pause(): Promise<void> {
    if (this.paused || this.destroyed) return;
    this.paused = true;
    this.suppressDrawing = true;
    this.controls?.cancelActivePointers();
    this.activePointerId = null;
    const gesture = this.activeGesture;
    this.activeGesture = null;

    try {
      if (gesture === 'stroke' && this.engine) {
        const changed = await this.engine.finishStroke();
        if (changed) {
          this.drawingRevision += 1;
          this.updateChallengeChecklistUi();
          this.updateHistoryButtons();
          this.markDirty();
        }
      } else if (gesture === 'shape' && this.engine) {
        const changed = await this.engine.finishShape();
        if (changed) {
          this.drawingRevision += 1;
          this.updateChallengeChecklistUi();
          this.updateHistoryButtons();
          this.markDirty();
        }
      } else {
        this.engine?.cancelPendingWork();
      }
    } catch {
      this.engine?.cancelPendingWork();
    }

    await this.flushAutosave();
  }

  resume(): void {
    if (!this.paused || this.destroyed) return;
    this.paused = false;
    this.suppressDrawing = false;
    this.updateHistoryButtons();
  }

  async flushAutosave(): Promise<void> {
    window.clearTimeout(this.saveTimer);
    if (this.savePromise) await this.savePromise;
    if (this.dirty) await this.saveProject(false);
    this.persistBrushSettings();
  }

  destroy(): void {
    this.destroyed = true;
    this.viewVersion += 1;
    window.clearTimeout(this.saveTimer);
    window.clearTimeout(this.brushSettingsTimer);
    this.persistBrushSettings();
    this.controls?.detach();
    this.controls = null;
    this.engine?.destroy();
    this.engine = null;
  }

  private editorMarkup(): string {
    const tools = TOOLS.map(tool => `<button type="button" class="art-tool ${tool.id === this.selectedTool ? 'is-active' : ''}" data-art-tool="${tool.id}" aria-label="${tool.hint}" title="${tool.hint}"><span>${tool.glyph}</span><small>${tool.label}</small></button>`).join('');
    const palette = ART_PALETTE.map(color => `<button type="button" class="art-swatch ${color === this.brush.color ? 'is-active' : ''}" data-art-color="${color}" style="--swatch:${color}" aria-label="اختاري اللون ${color}"></button>`).join('');
    return `<main class="art-studio-shell">
      <header class="art-studio-header">
        <button type="button" class="art-icon-button" data-art-home aria-label="الرئيسية" title="الرئيسية"><svg viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg></button>
        <div class="art-project-heading"><span class="art-eyebrow">استوديو الرسم</span><input id="art-project-name" maxlength="48" value="${this.escapeHtml(this.projectName)}" aria-label="اسم الرسمة" /></div>
        <div class="art-header-actions">
          <button type="button" class="art-icon-button" data-art-new title="رسمة جديدة" aria-label="رسمة جديدة">＋</button>
          <button type="button" class="art-icon-button" data-art-import title="استيراد صورة" aria-label="استيراد صورة">⇧</button>
          <input type="file" id="art-image-file" accept="image/png,image/jpeg,image/webp" hidden />
          <button type="button" class="art-icon-button" data-art-gallery title="المعرض" aria-label="المعرض">▦</button>
          <button type="button" class="art-icon-button" data-art-save title="حفظ الرسمة" aria-label="حفظ الرسمة">⌑</button>
          <button type="button" class="art-icon-button" data-art-export title="تصدير PNG" aria-label="تصدير PNG">⇩</button>
        </div>
      </header>

      <div class="art-studio-body">
        <section class="art-editor-column">
          <div class="art-editor-toolbar">
            <div class="art-tool-list" aria-label="أدوات الرسم">${tools}</div>
            <div class="art-history-actions">
              <button type="button" class="art-action-button" id="art-undo" title="تراجع">↶ <span>تراجع</span></button>
              <button type="button" class="art-action-button" id="art-redo" title="إعادة">↷ <span>إعادة</span></button>
              <button type="button" class="art-action-button" id="art-clear-layer" title="مسح الطبقة">مسح</button>
            </div>
          </div>

          <div class="art-workspace">
            <div class="art-canvas-viewport" id="art-viewport">
              <div class="art-canvas-stage" id="art-stage">
                <canvas id="art-composite" aria-label="لوحة الرسم"></canvas>
                <canvas id="art-preview" aria-hidden="true"></canvas>
              </div>
            </div>
          </div>

          <section class="art-controls-panel">
            <div class="art-control-top">
              <label class="art-control-field"><span>اللون</span><div class="art-color-pickers"><input type="color" id="art-color" value="${this.brush.color}" /><button type="button" class="art-color-wheel" id="art-color-wheel" aria-label="عجلة اختيار الألوان"></button></div></label>
              <label class="art-control-field art-range-field"><span>حجم الفرشاة <output id="art-size-output">${this.brush.size}</output></span><input type="range" id="art-size" min="1" max="96" value="${this.brush.size}" /></label>
              <label class="art-control-field art-range-field"><span>الشفافية <output id="art-opacity-output">${Math.round(this.brush.opacity * 100)}%</output></span><input type="range" id="art-opacity" min="5" max="100" value="${Math.round(this.brush.opacity * 100)}" /></label>
            </div>
            <label class="art-stabilizer-row"><span>تثبيت الخط <output id="art-stabilization-output">${Math.round((this.brush.stabilization ?? 0) * 100)}%</output></span><input type="range" id="art-stabilization" min="0" max="100" value="${Math.round((this.brush.stabilization ?? 0) * 100)}" /></label>
            <label class="art-shape-fill-toggle"><input type="checkbox" id="art-shape-filled"><span>تعبئة المستطيل والدائرة</span></label>
            <div class="art-palette-row"><span>ألوان سريعة</span><div class="art-palette">${palette}</div></div>
            <div class="art-canvas-actions">
              <label class="art-preset-field"><span>مساحة الرسم</span><select id="art-canvas-preset"><option value="portrait">طولي</option><option value="square">مربع</option><option value="landscape">عرضي</option><option value="custom">مخصص</option></select></label>
              <div class="art-custom-size" id="art-custom-size" hidden><input type="number" id="art-custom-width" min="${MIN_CANVAS_DIMENSION}" max="${MAX_CANVAS_DIMENSION}" value="960" aria-label="عرض اللوحة" /><span>×</span><input type="number" id="art-custom-height" min="${MIN_CANVAS_DIMENSION}" max="${MAX_CANVAS_DIMENSION}" value="1280" aria-label="ارتفاع اللوحة" /><button type="button" id="art-apply-size">تطبيق</button></div>
              <div class="art-zoom-actions"><button type="button" id="art-zoom-out" aria-label="تصغير">−</button><button type="button" id="art-zoom-reset">إعادة العرض</button><button type="button" id="art-zoom-in" aria-label="تكبير">+</button></div>
            </div>
            <div class="art-status" id="art-status" role="status">كل رسمة ليها حكاية.</div>
          </section>
        </section>

        <aside class="art-layers-panel">
          <div class="art-panel-heading"><div><span class="art-eyebrow">طبقاتك</span><h2>الطبقات</h2></div><div class="art-layer-heading-actions"><button type="button" class="art-duplicate-layer" id="art-duplicate-layer" aria-label="نسخ الطبقة الحالية" title="نسخ الطبقة">⧉</button><button type="button" class="art-add-layer" id="art-add-layer" aria-label="طبقة جديدة">+</button></div></div>
          <div class="art-layer-list" id="art-layer-list"></div>
          <div class="art-layer-actions">
            <button type="button" id="art-remove-layer">حذف الطبقة</button>
            <button type="button" id="art-rename-layer">تسمية</button>
            <button type="button" id="art-merge-layer">دمج لأسفل</button>
          </div>
          <label class="art-layer-opacity"><span>شفافية الطبقة</span><output id="art-layer-opacity-output">100%</output><input type="range" id="art-layer-opacity" min="0" max="100" value="100" /></label>
          <label class="art-layer-blend"><span>طريقة الدمج</span><select id="art-layer-blend">
            <option value="source-over">عادي</option>
            <option value="multiply">ضرب الألوان</option>
            <option value="screen">تفتيح</option>
            <option value="overlay">تراكب</option>
          </select></label>
          <div class="art-layer-note">الطبقات بتفضل منفصلة في الحفظ، وتقدري ترجعي تعدّلي كل واحدة.</div>
          <div class="art-challenge-dock" id="art-challenge-dock"></div>
        </aside>
      </div>
    </main>`;
  }

  private renderEditor(): void {
    if (this.destroyed) return;
    this.viewVersion += 1;
    this.controls?.detach();
    this.controls = null;
    this.engine?.destroy();
    this.engine = null;
    this.activePointerId = null;
    this.activeGesture = null;
    this.suppressDrawing = false;
    this.root.innerHTML = this.editorMarkup();
    this.mountCanvas();
    this.bindControls();
    this.renderChallengeDock();
    this.renderLayers();
    this.updateHistoryButtons();
  }

  private renderChallengeDock(): void {
    const dock = this.root.querySelector<HTMLElement>('#art-challenge-dock');
    if (!dock) return;

    if (!this.activeChallenge) {
      const completed = progress.getGame('art-studio').completedStages.length;
      dock.innerHTML = `<button type="button" class="art-challenges-button" id="art-challenge-list-open">
        تحديات الرسم <span>${completed}/20</span>
      </button>`;
      dock.querySelector('#art-challenge-list-open')?.addEventListener('click', () => this.renderChallengeList());
      return;
    }

    const checklist = this.activeChallenge.checklist.map((item, index) => `
      <label class="art-challenge-check-item">
        <input type="checkbox" data-art-check-item="${index}" ${this.challengeChecklistChecked.has(index) ? 'checked' : ''}>
        <span>${this.escapeHtml(item)}</span>
      </label>`).join('');
    const ready = hasCompleteChallengeChecklist(this.activeChallenge.checklist.length, this.challengeChecklistChecked) &&
      this.drawingRevision > this.challengeStartRevision;
    dock.innerHTML = `<div class="art-active-challenge">
      <div><small>التحدي الحالي · ${this.activeChallenge.id}/20</small><strong>${this.escapeHtml(this.activeChallenge.title)}</strong></div>
      <button type="button" data-art-submit-challenge ${ready ? '' : 'disabled'}>تسليم</button>
      <button type="button" data-art-cancel-challenge aria-label="إلغاء التحدي">×</button>
    </div>
    <div class="art-challenge-checklist">
      <div class="art-challenge-check-heading"><strong>راجعي شغلك</strong><small data-art-check-progress>${this.challengeChecklistChecked.size}/${this.activeChallenge.checklist.length} معايير</small></div>
      ${checklist}
    </div>`;
    dock.querySelector('[data-art-submit-challenge]')?.addEventListener('click', () => void this.completeActiveChallenge());
    dock.querySelector('[data-art-cancel-challenge]')?.addEventListener('click', () => this.cancelActiveChallenge());
    dock.querySelectorAll<HTMLInputElement>('[data-art-check-item]').forEach(input => {
      input.addEventListener('change', () => {
        const index = Number(input.dataset.artCheckItem);
        if (input.checked) this.challengeChecklistChecked.add(index);
        else this.challengeChecklistChecked.delete(index);
        this.updateChallengeChecklistUi();
      });
    });
  }

  private renderChallengeList(): void {
    this.root.querySelector('[data-art-challenge-overlay]')?.remove();
    const state = progress.getGame('art-studio');
    const cards = this.challenges.availableChallenges.map(challenge => {
      const completed = state.completedStages.includes(challenge.id);
      const unlocked = challenge.id <= state.unlockedStage;
      const status = completed ? 'مكتمل' : unlocked ? 'متاح' : 'مقفول';
      const tools = challenge.tools.map(tool => this.escapeHtml(tool)).join(' · ');
      const checklist = challenge.checklist.map(item => `<li>${this.escapeHtml(item)}</li>`).join('');
      const swatches = challenge.palette.map(color => `<i style="--challenge-color:${color}"></i>`).join('');
      return `<article class="art-challenge-card ${completed ? 'is-complete' : ''} ${unlocked ? '' : 'is-locked'}">
        <div class="art-challenge-card-top"><span>تحدي ${challenge.id}</span><b>${status}</b></div>
        <h3>${this.escapeHtml(challenge.title)}</h3>
        <div class="art-challenge-meta">${this.escapeHtml(challenge.category)} · ${this.escapeHtml(challenge.difficulty)}</div>
        <p>${this.escapeHtml(challenge.brief)}</p>
        <ul>${checklist}</ul>
        <small class="art-challenge-tools">الأدوات المقترحة: ${tools}</small>
        <div class="art-challenge-swatches">${swatches}</div>
        <button type="button" data-art-challenge-start="${challenge.id}" ${unlocked ? '' : 'disabled'}>${completed ? 'إعادة الرسم' : unlocked ? 'ابدئي التحدي' : 'افتحي التحديات السابقة الأول'}</button>
      </article>`;
    }).join('');

    this.root.insertAdjacentHTML('beforeend', `<div class="art-challenge-overlay" data-art-challenge-overlay role="dialog" aria-modal="true" aria-label="تحديات الرسم">
      <section class="art-challenge-dialog">
        <header><div><span class="art-eyebrow">20 تحدي متدرج</span><h2>رحلة الرسم</h2><p>اختاري تحديًا، وراجعي المعايير الثلاثة بنفسك أثناء الرسم. التقييم ذاتي، والتسليم بيفتح التحدي اللي بعده بعد حفظ تعديل جديد.</p></div>
          <button type="button" class="art-challenge-close" data-art-challenge-close aria-label="إغلاق">×</button>
        </header>
        <div class="art-challenge-list">${cards}</div>
      </section>
    </div>`);

    const overlay = this.root.querySelector<HTMLElement>('[data-art-challenge-overlay]');
    overlay?.querySelector('[data-art-challenge-close]')?.addEventListener('click', () => overlay.remove());
    overlay?.addEventListener('click', event => {
      if (event.target === overlay) overlay.remove();
    });
    overlay?.querySelectorAll<HTMLButtonElement>('[data-art-challenge-start]')?.forEach(button => {
      button.addEventListener('click', () => {
        const id = Number(button.dataset.artChallengeStart);
        const challenge = this.challenges.getChallenge(id);
        const current = progress.getGame('art-studio');
        if (!challenge || id > current.unlockedStage) return;
        this.activeChallenge = challenge;
        this.challengeChecklistChecked.clear();
        this.challengeStartRevision = this.drawingRevision;
        this.projectName = `تحدي ${challenge.id} - ${challenge.title}`;
        const nameInput = this.root.querySelector<HTMLInputElement>('#art-project-name');
        if (nameInput) nameInput.value = this.projectName;
        overlay.remove();
        this.renderChallengeDock();
        showToast(`بدأنا تحدي ${challenge.id}: ${challenge.brief}`);
      });
    });
  }

  private updateChallengeChecklistUi(): void {
    const challenge = this.activeChallenge;
    if (!challenge) return;
    const dock = this.root.querySelector<HTMLElement>('#art-challenge-dock');
    const counter = dock?.querySelector<HTMLElement>('[data-art-check-progress]');
    const submit = dock?.querySelector<HTMLButtonElement>('[data-art-submit-challenge]');
    if (counter) counter.textContent = `${this.challengeChecklistChecked.size}/${challenge.checklist.length} معايير`;
    if (submit) {
      submit.disabled = !hasCompleteChallengeChecklist(challenge.checklist.length, this.challengeChecklistChecked) ||
        this.drawingRevision <= this.challengeStartRevision;
    }
  }

  private async completeActiveChallenge(): Promise<void> {
    const challenge = this.activeChallenge;
    if (!challenge) return;
    if (!hasCompleteChallengeChecklist(challenge.checklist.length, this.challengeChecklistChecked)) {
      showToast('راجعي كل معايير التحدي وعلّمي عليها قبل التسليم.');
      return;
    }
    if (this.drawingRevision <= this.challengeStartRevision) {
      showToast('اعملي تعديل أو رسمة على اللوحة الأول، وبعدها سلّمي التحدي.');
      return;
    }
    try {
      if (this.dirty) await this.saveProject(false);
    } catch {
      showToast('مش قادرين نحفظ الرسمة؛ التحدي لسه ما اتسجلش.');
      return;
    }
    progress.completeStage('art-studio', challenge.id);
    this.activeChallenge = null;
    this.challengeChecklistChecked.clear();
    this.renderChallengeDock();
    showToast(`برافو! خلصتي تحدي ${challenge.id} وفتحنا التحدي اللي بعده.`);
  }

  private cancelActiveChallenge(): void {
    if (!this.activeChallenge) return;
    this.activeChallenge = null;
    this.challengeChecklistChecked.clear();
    this.renderChallengeDock();
    showToast('التحدي اتلغى، والرسمة فضلت زي ما هي.');
  }

  private mountCanvas(): void {
    const viewport = this.root.querySelector<HTMLElement>('#art-viewport');
    const stage = this.root.querySelector<HTMLElement>('#art-stage');
    if (!viewport || !stage) throw new Error('مش قادرين نجهّز مساحة الرسم');
    stage.style.aspectRatio = `${this.layers.width} / ${this.layers.height}`;
    stage.style.width = `min(100%, ${54 * this.layers.width / this.layers.height}svh)`;

    const composite = this.root.querySelector<HTMLCanvasElement>('#art-composite');
    const preview = this.root.querySelector<HTMLCanvasElement>('#art-preview');
    if (!composite || !preview) throw new Error('لوحة الرسم مش موجودة');
    this.engine = new DrawingEngine(this.layers, composite, preview);
    this.controls = new CanvasControls(viewport, stage, {
      onGestureChange: active => {
        if (active) {
          this.suppressDrawing = true;
          this.activePointerId = null;
          this.activeGesture = null;
          this.engine?.cancelGesture();
        }
      }
    });
    this.controls.attach();
    viewport.addEventListener('pointerdown', this.onPointerDown);
    viewport.addEventListener('pointermove', this.onPointerMove);
    viewport.addEventListener('pointerup', this.onPointerUp);
    viewport.addEventListener('pointercancel', this.onPointerCancel);
  }

  private bindControls(): void {
    this.root.querySelector('[data-art-home]')?.addEventListener('click', () => void this.leaveStudio());
    this.root.querySelector('[data-art-gallery]')?.addEventListener('click', () => void this.openGallery());
    this.root.querySelector('[data-art-import]')?.addEventListener('click', () => {
      this.root.querySelector<HTMLInputElement>('#art-image-file')?.click();
    });
    this.root.querySelector<HTMLInputElement>('#art-image-file')?.addEventListener('change', event => {
      const input = event.currentTarget as HTMLInputElement;
      const file = input.files?.[0];
      if (file) void this.importImageFile(file);
      input.value = '';
    });
    this.root.querySelector('[data-art-new]')?.addEventListener('click', () => void this.startNewProject());
    this.root.querySelector('[data-art-save]')?.addEventListener('click', () => void this.saveProject(true));
    this.root.querySelector('[data-art-export]')?.addEventListener('click', () => void this.exportPng());

    this.root.querySelectorAll<HTMLButtonElement>('[data-art-tool]').forEach(button => {
      button.addEventListener('click', () => {
        const tool = button.dataset.artTool as ArtTool | undefined;
        if (!tool) return;
        this.selectedTool = tool;
        if (BRUSH_TOOLS.includes(tool as BrushSettings['tool'])) {
          this.brush.tool = tool as BrushSettings['tool'];
          this.scheduleBrushSettingsSave();
        }
        this.updateToolButtons();
        this.updateShapeFillAvailability();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-art-color]').forEach(button => {
      button.addEventListener('click', () => this.setColor(button.dataset.artColor ?? this.brush.color));
    });

    this.root.querySelector<HTMLInputElement>('#art-color')?.addEventListener('input', event => {
      this.setColor((event.currentTarget as HTMLInputElement).value);
    });
    const colorWheel = this.root.querySelector<HTMLButtonElement>('#art-color-wheel');
    let wheelDragging = false;
    const pickWheelColor = (event: PointerEvent): void => {
      if (!colorWheel) return;
      const rect = colorWheel.getBoundingClientRect();
      this.setColor(pointToColorWheel(event.clientX, event.clientY, rect));
    };
    colorWheel?.addEventListener('pointerdown', event => {
      wheelDragging = true;
      colorWheel.setPointerCapture(event.pointerId);
      pickWheelColor(event);
    });
    colorWheel?.addEventListener('pointermove', event => {
      if (wheelDragging) pickWheelColor(event);
    });
    colorWheel?.addEventListener('pointerup', () => { wheelDragging = false; });
    colorWheel?.addEventListener('pointercancel', () => { wheelDragging = false; });
    this.root.querySelector<HTMLInputElement>('#art-size')?.addEventListener('input', event => {
      this.brush.size = Number((event.currentTarget as HTMLInputElement).value);
      this.setOutput('#art-size-output', String(this.brush.size));
      this.scheduleBrushSettingsSave();
    });
    this.root.querySelector<HTMLInputElement>('#art-opacity')?.addEventListener('input', event => {
      this.brush.opacity = Number((event.currentTarget as HTMLInputElement).value) / 100;
      this.setOutput('#art-opacity-output', `${Math.round(this.brush.opacity * 100)}%`);
      this.scheduleBrushSettingsSave();
    });
    this.root.querySelector<HTMLInputElement>('#art-stabilization')?.addEventListener('input', event => {
      this.brush.stabilization = Number((event.currentTarget as HTMLInputElement).value) / 100;
      this.setOutput('#art-stabilization-output', `${Math.round(this.brush.stabilization * 100)}%`);
      this.scheduleBrushSettingsSave();
    });

    this.root.querySelector('#art-undo')?.addEventListener('click', () => void this.runHistory('undo'));
    this.root.querySelector('#art-redo')?.addEventListener('click', () => void this.runHistory('redo'));
    this.root.querySelector('#art-clear-layer')?.addEventListener('click', () => void this.clearLayer());
    this.root.querySelector('#art-add-layer')?.addEventListener('click', () => this.addLayer());
    this.root.querySelector('#art-duplicate-layer')?.addEventListener('click', () => this.duplicateLayer());
    this.root.querySelector('#art-remove-layer')?.addEventListener('click', () => this.removeLayer());
    this.root.querySelector('#art-rename-layer')?.addEventListener('click', () => this.renameLayer());
    this.root.querySelector('#art-merge-layer')?.addEventListener('click', () => this.mergeLayer());
    this.root.querySelector<HTMLInputElement>('#art-layer-opacity')?.addEventListener('input', event => {
      const value = Number((event.currentTarget as HTMLInputElement).value) / 100;
      const active = this.layers.activeLayer;
      this.layers.setOpacity(active.id, value);
      this.setOutput('#art-layer-opacity-output', `${Math.round(value * 100)}%`);
      this.engine?.render();
      this.markDirty();
    });
    this.root.querySelector<HTMLSelectElement>('#art-layer-blend')?.addEventListener('change', event => {
      const mode = (event.currentTarget as HTMLSelectElement).value;
      const active = this.layers.activeLayer;
      if (!this.layers.setBlendMode(active.id, mode)) {
        this.syncLayerOpacity();
        return;
      }
      this.engine?.render();
      this.markDirty();
    });

    this.root.querySelector<HTMLButtonElement>('#art-zoom-in')?.addEventListener('click', () => this.controls?.zoomBy(1.18));
    this.root.querySelector<HTMLButtonElement>('#art-zoom-out')?.addEventListener('click', () => this.controls?.zoomBy(0.85));
    this.root.querySelector<HTMLButtonElement>('#art-zoom-reset')?.addEventListener('click', () => this.controls?.reset());
    this.root.querySelector<HTMLSelectElement>('#art-canvas-preset')?.addEventListener('change', event => {
      const preset = (event.currentTarget as HTMLSelectElement).value as CanvasPreset;
      this.setCustomSizeVisibility(preset === 'custom');
      if (preset !== 'custom') {
        const size = CANVAS_PRESETS[preset];
        void this.resizeCanvas(size.width, size.height);
      }
    });
    this.root.querySelector<HTMLButtonElement>('#art-apply-size')?.addEventListener('click', () => {
      const width = Number(this.root.querySelector<HTMLInputElement>('#art-custom-width')?.value);
      const height = Number(this.root.querySelector<HTMLInputElement>('#art-custom-height')?.value);
      void this.resizeCanvas(width, height);
    });
    this.root.querySelector('#art-challenge-list-open')?.addEventListener('click', () => this.renderChallengeList());
    this.root.querySelector('[data-art-submit-challenge]')?.addEventListener('click', () => void this.completeActiveChallenge());
    this.root.querySelector('[data-art-cancel-challenge]')?.addEventListener('click', () => this.cancelActiveChallenge());

    this.root.querySelector<HTMLInputElement>('#art-project-name')?.addEventListener('change', event => {
      this.projectName = (event.currentTarget as HTMLInputElement).value.trim().slice(0, 48) || 'رسمة جديدة';
      this.markDirty();
    });
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.paused || this.destroyed) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (this.suppressDrawing || !this.controls || this.controls.pointerCount !== 1 || !this.engine) return;
    const point = this.canvasPoint(event);
    this.activePointerId = event.pointerId;

    if (this.selectedTool === 'fill') {
      this.activePointerId = null;
      void this.engine.fill(point, this.brush.color, this.brush.opacity).then(changed => {
        if (changed) { this.drawingRevision += 1;
          this.updateChallengeChecklistUi(); this.markDirty(); }
      }).catch(() => showToast('مش قادرين نلوّن المساحة دي.'));
      return;
    }
    if (this.selectedTool === 'eyedropper') {
      this.activePointerId = null;
      const color = this.engine.sampleColor(point);
      if (color) this.setColor(color);
      this.selectedTool = this.brush.tool;
      this.updateToolButtons();
      return;
    }
    if (this.selectedTool === 'text') {
      this.activePointerId = null;
      const value = window.prompt('اكتبي النص اللي عايزة تضيفيه');
      if (!value?.trim()) return;
      void this.engine.addText(
        point,
        value,
        this.brush.color,
        this.brush.opacity,
        this.brush.size * 4
      ).then(changed => {
        if (!changed) return;
        this.drawingRevision += 1;
        this.updateChallengeChecklistUi();
        this.markDirty();
        this.updateHistoryButtons();
        audio.play('open');
      }).catch(() => showToast('مش قادرين نضيفوا النص على اللوحة.'));
      return;
    }
    if (SHAPE_TOOLS.includes(this.selectedTool as ShapeTool)) {
      this.activeGesture = 'shape';
      const fillShapes = this.root.querySelector<HTMLInputElement>('#art-shape-filled')?.checked ?? false;
      this.engine.beginShape(this.selectedTool as ShapeTool, point, this.brush, fillShapes);
      return;
    }
    this.activeGesture = 'stroke';
    this.engine.beginStroke(point, { ...this.brush, tool: this.selectedTool as BrushSettings['tool'] });
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (this.paused || this.destroyed || this.activePointerId !== event.pointerId || this.suppressDrawing || !this.engine || this.controls?.pointerCount !== 1) return;
    const samples = event.getCoalescedEvents?.() ?? [];
    const events = samples.length ? samples : [event];
    if (this.activeGesture === 'shape') {
      this.engine.updateShape(this.canvasPoint(event));
    } else if (this.activeGesture === 'stroke') {
      for (const sample of events) this.engine.appendStroke(this.canvasPoint(sample));
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.paused || this.destroyed) {
      this.activePointerId = null;
      this.activeGesture = null;
      return;
    }
    if (this.suppressDrawing) {
      if (this.controls?.pointerCount === 0) this.suppressDrawing = false;
      this.activePointerId = null;
      return;
    }
    if (this.activePointerId !== event.pointerId || !this.engine) return;
    this.activePointerId = null;
    const gesture = this.activeGesture;
    this.activeGesture = null;
    if (gesture === 'stroke') this.engine.appendStroke(this.canvasPoint(event));
    const finished = gesture === 'shape'
      ? this.engine.finishShape()
      : gesture === 'stroke'
        ? this.engine.finishStroke()
        : Promise.resolve(false);
    void finished.then(changed => {
      if (changed) {
        this.drawingRevision += 1;
          this.updateChallengeChecklistUi();
        this.audioDrawFeedback();
        this.markDirty();
      }
      this.updateHistoryButtons();
    });
  };

  private readonly onPointerCancel = (event: PointerEvent): void => {
    if (this.paused || this.destroyed) {
      this.activePointerId = null;
      this.activeGesture = null;
      return;
    }
    if (this.controls?.pointerCount === 0) this.suppressDrawing = false;
    if (this.activePointerId === event.pointerId) {
      this.activePointerId = null;
      this.activeGesture = null;
      this.engine?.cancelGesture();
    }
  };

  private canvasPoint(event: PointerEvent): ArtPoint {
    const canvas = this.root.querySelector<HTMLCanvasElement>('#art-preview');
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const point: ArtPoint = {
      x: (event.clientX - rect.left) * canvas.width / Math.max(1, rect.width),
      y: (event.clientY - rect.top) * canvas.height / Math.max(1, rect.height)
    };
    if (event.pointerType === 'pen' && Number.isFinite(event.pressure) && event.pressure > 0) {
      point.pressure = Math.min(1, Math.max(0, event.pressure));
    }
    return point;
  }

  private setColor(color: string): void {
    this.brush.color = color;
    this.scheduleBrushSettingsSave();
    const input = this.root.querySelector<HTMLInputElement>('#art-color');
    if (input) input.value = color;
    this.root.querySelector<HTMLButtonElement>('#art-color-wheel')?.style.setProperty('--selected-color', color);
    this.root.querySelectorAll<HTMLElement>('[data-art-color]').forEach(button => {
      button.classList.toggle('is-active', button.dataset.artColor === color);
    });
  }

  private updateShapeFillAvailability(): void {
    const toggle = this.root.querySelector<HTMLInputElement>('#art-shape-filled');
    if (toggle) {
      toggle.disabled = !['rectangle', 'ellipse'].includes(this.selectedTool);
      toggle.parentElement?.classList.toggle('is-disabled', toggle.disabled);
    }
  }

  private updateToolButtons(): void {
    this.root.querySelectorAll<HTMLElement>('[data-art-tool]').forEach(button => {
      button.classList.toggle('is-active', button.dataset.artTool === this.selectedTool);
    });
  }

  private renderLayers(): void {
    const list = this.root.querySelector<HTMLElement>('#art-layer-list');
    if (!list) return;
    const layers = this.layers.getLayers();
    list.innerHTML = layers.map(layer => `
      <div class="art-layer-row ${layer.active ? 'is-active' : ''}" data-layer-id="${layer.id}">
        <button type="button" class="art-layer-select" data-layer-select="${layer.id}"><span>${this.escapeHtml(layer.name)}</span></button>
        <button type="button" class="art-layer-visibility-button" data-layer-visibility="${layer.id}" aria-label="${layer.visible ? 'إخفاء الطبقة' : 'إظهار الطبقة'}"><span class="art-layer-visibility ${layer.visible ? 'is-visible' : ''}"></span></button>
        <div class="art-layer-row-actions"><button type="button" data-layer-up="${layer.id}" aria-label="رفع الطبقة">↑</button><button type="button" data-layer-down="${layer.id}" aria-label="تنزيل الطبقة">↓</button></div>
      </div>`).join('');

    list.querySelectorAll<HTMLElement>('[data-layer-select]').forEach(button => {
      button.addEventListener('click', () => {
        const id = button.dataset.layerSelect;
        if (!id || !this.layers.setActive(id)) return;
        this.renderLayers();
        this.syncLayerOpacity();
        this.updateHistoryButtons();
        this.markDirty();
      });
    });

    list.querySelectorAll<HTMLElement>('[data-layer-visibility]').forEach(button => {
      button.addEventListener('click', () => {
        const id = button.dataset.layerVisibility;
        const layer = id ? this.layers.getLayer(id) : null;
        if (!layer || !id) return;
        this.layers.setVisibility(id, !layer.visible);
        this.renderLayers();
        this.engine?.render();
        this.markDirty();
      });
    });

    list.querySelectorAll<HTMLElement>('[data-layer-up]').forEach(button => {
      button.addEventListener('click', () => this.moveLayer(button.dataset.layerUp, 1));
    });
    list.querySelectorAll<HTMLElement>('[data-layer-down]').forEach(button => {
      button.addEventListener('click', () => this.moveLayer(button.dataset.layerDown, -1));
    });
    this.syncLayerOpacity();
  }

  private syncLayerOpacity(): void {
    const active = this.layers.activeLayer;
    const slider = this.root.querySelector<HTMLInputElement>('#art-layer-opacity');
    if (slider) slider.value = String(Math.round(active.opacity * 100));
    const blendSelect = this.root.querySelector<HTMLSelectElement>('#art-layer-blend');
    if (blendSelect) blendSelect.value = active.blendMode;
    this.setOutput('#art-layer-opacity-output', `${Math.round(active.opacity * 100)}%`);
  }

  private async importImageFile(file: File): Promise<void> {
    const engine = this.engine;
    if (!engine || this.destroyed) return;
    if (!isSupportedImageFile(file)) {
      showToast('اختاري صورة PNG أو JPG أو WebP بحجم أقل من 12 ميجابايت.');
      return;
    }

    let bitmap: ImageBitmap | null = null;
    try {
      showToast('بنجهّز الصورة للاستيراد...');
      bitmap = await createImageBitmap(file);
      if (!isSafeImageDimensions(bitmap.width, bitmap.height)) {
        showToast('أبعاد الصورة كبيرة جدًا للاستيراد الآمن.');
        return;
      }
      if (this.destroyed || this.engine !== engine) return;
      const changed = await engine.importImage(bitmap, bitmap.width, bitmap.height);
      if (!changed) {
        showToast('مقدرناش نضيف الصورة للطبقة الحالية.');
        return;
      }
      this.drawingRevision += 1;
      this.updateChallengeChecklistUi();
      this.updateHistoryButtons();
      this.markDirty();
      showToast('اتضافت الصورة للطبقة الحالية. تقدري ترجعي عنها بزر التراجع.');
      audio.play('open');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'حصلت مشكلة أثناء استيراد الصورة.');
    } finally {
      bitmap?.close();
    }
  }

  private duplicateLayer(): void {
    try {
      this.layers.duplicateLayer();
      this.engine?.render();
      this.renderLayers();
      this.syncLayerOpacity();
      this.updateHistoryButtons();
      this.markDirty();
      audio.play('open');
      showToast('اتعملت نسخة من الطبقة الحالية.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'تعذر نسخ الطبقة.');
    }
  }

  private addLayer(): void {
    try {
      this.layers.addLayer();
      this.engine?.render();
      this.renderLayers();
      this.updateHistoryButtons();
      this.markDirty();
      audio.play('tap');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'تعذر إضافة طبقة جديدة.');
    }
  }

  private removeLayer(): void {
    const activeId = this.layers.activeLayer.id;
    if (!this.layers.removeLayer(activeId)) {
      showToast('لازم تفضلي محتفظة بطبقة واحدة على الأقل.');
      return;
    }
    this.engine?.clearHistory(activeId);
    this.engine?.render();
    this.renderLayers();
    this.updateHistoryButtons();
    this.markDirty();
  }

  private renameLayer(): void {
    const active = this.layers.activeLayer;
    const name = window.prompt('اكتبي اسم الطبقة الجديدة', active.name);
    if (name === null) return;
    if (!this.layers.renameLayer(active.id, name)) {
      showToast('اكتبي اسم واضح للطبقة.');
      return;
    }
    this.renderLayers();
    this.markDirty();
  }

  private mergeLayer(): void {
    const upperId = this.layers.activeLayer.id;
    const activeIndex = this.layers.getLayers().findIndex(layer => layer.id === upperId);
    const layerViews = this.layers.getLayers();
    const lower = activeIndex > 0 ? this.layers.getLayer(layerViews[activeIndex - 1]!.id) : null;
    const upper = this.layers.getLayer(upperId);
    if (lower && upper && (lower.opacity !== 1 || lower.blendMode !== 'source-over' || upper.blendMode !== 'source-over')) {
      showToast('عشان نحافظ على شكل الرسمة، خلي الطبقتين بوضع عادي والطبقة السفلية بشفافية 100% قبل الدمج.');
      return;
    }
    const lowerId = lower?.id;
    if (!this.layers.mergeActiveDown()) {
      showToast('اختاري طبقة فوق طبقة تانية عشان ندمجها.');
      return;
    }
    this.engine?.clearHistory(upperId);
    if (lowerId) this.engine?.clearHistory(lowerId);
    this.engine?.render();
    this.renderLayers();
    this.updateHistoryButtons();
    this.markDirty();
  }

  private moveLayer(id: string | undefined, direction: 1 | -1): void {
    if (!id) return;
    const layers = this.layers.getLayers();
    const index = layers.findIndex(layer => layer.id === id);
    const target = index + direction;
    if (!this.layers.moveLayer(id, target)) return;
    this.renderLayers();
    this.engine?.render();
    this.markDirty();
  }

  private async clearLayer(): Promise<void> {
    if (!this.engine) return;
    if (!window.confirm('تمسحي كل اللي مرسوم في الطبقة الحالية؟')) return;
    await this.engine.clearActiveLayer();
    this.updateHistoryButtons();
    this.markDirty();
  }

  private async runHistory(direction: 'undo' | 'redo'): Promise<void> {
    if (!this.engine) return;
    const changed = direction === 'undo' ? await this.engine.undo() : await this.engine.redo();
    if (changed) this.markDirty();
    this.updateHistoryButtons();
  }

  private updateHistoryButtons(): void {
    const undo = this.root.querySelector<HTMLButtonElement>('#art-undo');
    const redo = this.root.querySelector<HTMLButtonElement>('#art-redo');
    if (undo) undo.disabled = !this.engine?.canUndo();
    if (redo) redo.disabled = !this.engine?.canRedo();
  }

  private setCustomSizeVisibility(visible: boolean): void {
    const box = this.root.querySelector<HTMLElement>('#art-custom-size');
    if (box) box.hidden = !visible;
  }

  private async resizeCanvas(width: number, height: number): Promise<void> {
    const viewVersion = ++this.viewVersion;
    if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width < MIN_CANVAS_DIMENSION || height < MIN_CANVAS_DIMENSION ||
      width > MAX_CANVAS_DIMENSION || height > MAX_CANVAS_DIMENSION) {
      showToast('المقاس لازم يكون بين 256 و2048 بكسل.');
      return;
    }
    if (this.dirty) {
      if (!window.confirm('تغيير مقاس اللوحة هيمسح محتوى الرسمة الحالية. نحفظها الأول ونكمّل؟')) return;
      try {
        await this.saveProject(false);
      } catch {
        return;
      }
    }
    if (this.destroyed || viewVersion !== this.viewVersion) return;
    this.layers = new LayersManager(width, height);
    this.projectId = undefined;
    this.createdAt = Date.now();
    this.dirty = false;
    this.renderEditor();
    showToast('جهزنا مساحة رسم جديدة بالمقاس اللي اخترتيه.');
  }

  private async saveProject(force: boolean): Promise<void> {
    if (this.savePromise) {
      await this.savePromise;
      if (force || this.dirty) return this.saveProject(force);
      return;
    }
    if (!force && !this.dirty && this.projectId) return;

    const pending = this.performSave();
    this.savePromise = pending;
    try {
      await pending;
      if (force) showToast('رسمةك اتحفظت في المعرض.');
    } finally {
      if (this.savePromise === pending) this.savePromise = null;
    }
    if (this.dirty && !this.destroyed) this.scheduleAutosave(350);
  }

  private async performSave(): Promise<void> {
    const targetLayers = this.layers;
    const targetEngine = this.engine;
    if (!targetEngine || this.destroyed) return;
    const version = this.editVersion;
    const targetId = this.projectId;
    const targetName = this.projectName;
    const targetCreatedAt = this.createdAt;

    try {
      const thumbnail = await this.createThumbnail(targetEngine);
      const saved = await projects.save({
        ...(targetId ? { id: targetId } : {}),
        name: targetName,
        width: targetLayers.width,
        height: targetLayers.height,
        activeLayerId: targetLayers.activeLayer.id,
        layers: await targetLayers.serialize(),
        thumbnail,
        createdAt: targetCreatedAt
      });
      if (this.layers === targetLayers && this.projectId === targetId) {
        this.projectId = saved.id;
        this.createdAt = saved.createdAt;
        this.dirty = this.editVersion !== version;
        const status = this.root.querySelector<HTMLElement>('#art-status');
        if (status) status.textContent = this.dirty
          ? 'فيه تعديلات جديدة هتتحفظ كمان لحظات...'
          : 'اتحفظت رسمةك على الجهاز.';
      }
      audio.play('save');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'حصلت مشكلة وإحنا بنحفظ الرسمة.');
      throw error;
    }
  }

  private async createThumbnail(engine: DrawingEngine): Promise<Blob> {
    const source = engine.compositeCanvas;
    const ratio = source.width / source.height;
    const width = Math.min(240, Math.max(96, Math.round(220 * ratio)));
    const height = Math.min(240, Math.max(96, Math.round(220 / ratio)));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('تعذر إنشاء صورة المعاينة');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
    context.drawImage(source, 0, 0, width, height);
    return canvasToBlob(canvas);
  }

  private async exportPng(): Promise<void> {
    if (!this.engine) return;
    try {
      const blob = await canvasToBlob(this.engine.compositeCanvas);
      await projects.exportPng(blob, this.projectName);
      showToast('الرسمة جاهزة للمشاركة.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'تعذر تصدير الرسمة.');
    }
  }

  private scheduleBrushSettingsSave(): void {
    window.clearTimeout(this.brushSettingsTimer);
    this.brushSettingsTimer = window.setTimeout(() => this.persistBrushSettings(), 250);
  }

  private persistBrushSettings(): void {
    window.clearTimeout(this.brushSettingsTimer);
    this.brushSettingsTimer = 0;
    storage.set('art-studio:brush-settings', this.brush);
  }

  private markDirty(): void {
    this.dirty = true;
    this.editVersion += 1;
    const status = this.root.querySelector<HTMLElement>('#art-status');
    if (status) status.textContent = 'فيه تعديلات لسه متحفظتش...';
    this.scheduleAutosave(1000);
  }

  private scheduleAutosave(delay: number): void {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      void this.saveProject(false).catch(() => undefined);
    }, delay);
  }

  private async openGallery(): Promise<void> {
    const viewVersion = ++this.viewVersion;
    try {
      if (this.dirty) await this.saveProject(false);
    } catch {
      return;
    }
    if (this.destroyed || viewVersion !== this.viewVersion) return;
    this.controls?.detach();
    this.controls = null;
    this.engine?.destroy();
    this.engine = null;
    await renderGallery(this.root, {
      onOpen: id => void this.openProject(id),
      onBack: () => this.renderEditor(),
      onNew: () => void this.startNewProject(),
      isCurrent: () => !this.destroyed && viewVersion === this.viewVersion
    });
  }

  private async openProject(id: string): Promise<void> {
    const viewVersion = ++this.viewVersion;
    try {
      const record = await projects.loadProject(id);
      if (this.destroyed || viewVersion !== this.viewVersion) return;
      if (!record) {
        showToast('مش لاقيين الرسمة دي في المعرض.');
        await this.openGallery();
        return;
      }
      const restoredLayers = await LayersManager.restore(record.width, record.height, record.layers, record.activeLayerId);
      if (this.destroyed || viewVersion !== this.viewVersion) return;
      this.layers = restoredLayers;
      this.projectName = record.name;
      this.projectId = record.id;
      this.createdAt = record.createdAt;
      this.dirty = false;
      this.renderEditor();
      showToast('فتحنا الرسمة. كمّلي من آخر مكان وقفتي عنده.');
    } catch (error) {
      if (this.destroyed || viewVersion !== this.viewVersion) return;
      showToast(error instanceof Error ? error.message : 'تعذر فتح الرسمة.');
    }
  }

  private async startNewProject(): Promise<void> {
    const viewVersion = ++this.viewVersion;
    if (this.dirty) {
      const save = window.confirm('تحفظي الرسمة الحالية قبل ما تبدأي واحدة جديدة؟');
      if (save) {
        try { await this.saveProject(true); } catch { return; }
      }
    }
    if (this.destroyed || viewVersion !== this.viewVersion) return;
    this.projectId = undefined;
    this.projectName = 'رسمة جديدة';
    this.createdAt = Date.now();
    this.dirty = false;
    this.layers = new LayersManager(960, 1280);
    this.brush = defaultBrushSettings();
    this.selectedTool = 'pencil';
    this.scheduleBrushSettingsSave();
    this.renderEditor();
  }

  private async leaveStudio(): Promise<void> {
    const viewVersion = ++this.viewVersion;
    try {
      if (this.dirty) await this.saveProject(false);
    } catch {
      return;
    }
    if (this.destroyed || viewVersion !== this.viewVersion) return;
    window.clearTimeout(this.saveTimer);
    this.destroy();
    this.onHome();
  }

  private audioDrawFeedback(): void {
    audio.play('tap');
  }

  private setOutput(selector: string, value: string): void {
    const output = this.root.querySelector<HTMLOutputElement>(selector);
    if (output) output.value = value;
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character] ?? character);
  }
}
