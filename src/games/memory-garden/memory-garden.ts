import './styles/memory-garden.css';
import { audio } from '../../core/audio-manager';
import { progress } from '../../core/progress-manager';
import { getMemoryGardenLevel, MEMORY_MAX_STAGE } from './level-data';
import { MatchingEngine } from './matching-engine';
import { memoryCardArt } from './card-art';
import { calculateMemoryStars, getMemoryTimedLimitMs } from './scoring-system';
import {
  createMemorySession,
  loadMemorySession,
  saveMemorySession
} from './session-store';
import { getMemoryBestRecord, saveMemoryBestRecord } from './record-store';
import type { MemoryGardenLevel, MemoryMode, MemorySession } from './types';

export interface MemoryGardenActions {
  onHome: () => void;
  onStages: (mode: MemoryMode) => void;
  onNext: (stage: number, mode: MemoryMode) => void;
}

const MISMATCH_DELAY = 850;
const HINT_PREVIEW_DELAY = 1250;
const QUICK_PEEK_DELAY = 2000;
const FREEZE_DURATION = 5000;

const HOME_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></svg>';
const HINT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.3 6.1L21 10l-6.7 1.9L12 18l-2.3-6.1L3 10l6.7-1.9L12 2Z"/><path d="M19 16v5m-2.5-2.5h5"/></svg>';
const PEEK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.7"/></svg>';
const FREEZE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M4 6l16 12M20 6 4 18M7 3l5 4 5-4M7 21l5-4 5 4"/></svg>';

export class MemoryGardenGame {
  private readonly level: MemoryGardenLevel;
  private readonly engine: MatchingEngine;
  private session: MemorySession;
  private mismatchTimer: number | null = null;
  private previewTimer: number | null = null;
  private clockTimer: number | null = null;
  private lastTickAt = 0;
  private lastPersistAt = 0;
  private paused = false;
  private disposed = false;
  private previewCardIds = new Set<number>();
  private bestRecord: ReturnType<typeof getMemoryBestRecord>;
  private isNewBest = false;

  constructor(
    private readonly root: HTMLElement,
    stage: number,
    private readonly mode: MemoryMode,
    private readonly actions: MemoryGardenActions
  ) {
    this.level = getMemoryGardenLevel(stage);
    this.session = loadMemorySession(this.level, mode);
    this.engine = new MatchingEngine(this.level.cards);
    this.engine.restore({
      revealedIds: this.session.revealedCardIds,
      matchedPairIds: this.session.matchedPairIds,
      attempts: this.session.attempts
    });
    this.bestRecord = getMemoryBestRecord(stage, mode);
    if (this.engine.isComplete) {
      this.session.complete = true;
      const snapshot = this.engine.snapshot();
      const stars = calculateMemoryStars(this.mode, this.level.pairCount, snapshot.attempts, this.session.elapsedMs);
      progress.completeStage('memory-garden', this.level.id);
      const recoveredRecord = saveMemoryBestRecord({
        stage: this.level.id,
        mode: this.mode,
        stars,
        attempts: snapshot.attempts,
        elapsedMs: this.session.elapsedMs
      });
      this.bestRecord = recoveredRecord.record;
      this.isNewBest = recoveredRecord.isNewBest;
      this.persist();
    }
  }

  mount(): void {
    this.render();
    if (this.mode === 'timed' && this.session.timerStarted && !this.session.complete && !this.session.failed) this.startClock();
  }

  pause(): void {
    if (this.paused || this.disposed) return;
    this.tickClock();
    this.paused = true;
    this.stopClock();
    this.clearMismatchTimer();
    if (this.engine.snapshot().phase === 'resolving') this.engine.resolveMismatch();
    this.clearPreview();
    this.persist();
    this.syncCardUi();
    this.syncToolsUi();
  }

  resume(): void {
    if (!this.paused || this.disposed) return;
    this.paused = false;
    if (this.mode === 'timed' && this.session.timerStarted && !this.session.complete && !this.session.failed) this.startClock();
    this.render();
  }

  flushSave(): void {
    this.tickClock();
    this.persist();
  }

  destroy(): void {
    if (this.disposed) return;
    this.flushSave();
    this.stopClock();
    this.clearMismatchTimer();
    this.clearPreview();
    this.disposed = true;
  }

  private render(): void {
    const snapshot = this.engine.snapshot();
    const revealed = new Set(snapshot.revealedIds);
    const matched = new Set(snapshot.matchedPairIds);
    const tools = this.renderTools();
    const modeLabel = this.mode === 'timed' ? 'تحدي الوقت' : 'من غير وقت';
    const timerLabel = this.mode === 'timed'
      ? `<div class="memory-stat memory-time"><span>الوقت المتبقي</span><strong id="memory-timer">${this.formatTime(Math.max(0, getMemoryTimedLimitMs(this.level.pairCount) - this.session.elapsedMs))}</strong></div>`
      : '';

    this.root.innerHTML = `
      <main class="game-screen memory-garden-screen">
        <header class="game-topbar memory-topbar">
          <button class="icon-button home-button" data-memory-home aria-label="الرئيسية">${HOME_ICON}</button>
          <div class="level-title"><span class="eyebrow">حديقة الذاكرة</span><strong>المرحلة ${this.level.id}</strong></div>
          <button class="memory-stage-button" data-memory-stages>المراحل</button>
        </header>

        <section class="memory-mode-row">
          <span class="memory-mode-pill">${modeLabel}</span>
          <span class="memory-pair-progress"><b id="memory-pairs">${snapshot.matchedPairIds.length}</b> / ${this.level.pairCount} زوج</span>
        </section>

        <section class="memory-stats" aria-label="إحصائيات المرحلة">
          <div class="memory-stat"><span>المحاولات</span><strong id="memory-attempts">${snapshot.attempts}</strong></div>
          ${timerLabel}
          <div class="memory-stat"><span>البطاقات</span><strong>${this.level.cards.length}</strong></div>
        </section>

        <section class="memory-board-frame">
          <div class="memory-card-grid memory-layout-${this.level.layoutVariant}" id="memory-card-grid" aria-label="بطاقات حديقة الذاكرة">
            ${this.level.cards.map(card => {
              const isMatched = matched.has(card.pairId);
              const isRevealed = revealed.has(card.id);
              const isPreview = this.previewCardIds.has(card.id);
              const visible = isMatched || isRevealed || isPreview;
              const label = isMatched ? 'زوج مكتمل' : visible ? 'بطاقة مكشوفة' : 'بطاقة مخفية';
              return `<button type="button" class="memory-card ${visible ? 'is-visible' : ''} ${isMatched ? 'is-matched' : ''} ${isPreview && !isMatched ? 'is-preview' : ''}" data-memory-card="${card.id}" aria-label="${label} رقم ${card.id + 1}" aria-pressed="${visible}" ${isMatched || this.isInputLocked() || this.session.complete || this.session.failed ? 'disabled' : ''}>
                <span class="memory-card-inner">
                  <span class="memory-card-back" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M50 16 57 39 80 46 57 53 50 76 43 53 20 46 43 39Z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="50" cy="46" r="5" fill="currentColor"/></svg></span>
                  <span class="memory-card-front">${memoryCardArt(card.symbol)}</span>
                </span>
              </button>`;
            }).join('')}
          </div>
        </section>

        <p class="memory-feedback" id="memory-feedback">${this.session.failed ? 'الوقت خلص. تقدري تعيدي التحدي من الأول.' : this.session.complete ? 'المرحلة دي متكملة بالفعل.' : this.mode === 'timed' && !this.session.timerStarted ? 'الوقت هيبدأ مع أول بطاقة تفتحيها.' : 'اقلبي بطاقتين وحاولي تفتكري أماكن الأزواج.'}</p>
        ${tools}
        ${this.session.failed ? this.renderFailureOverlay() : this.session.complete ? this.renderCompleteOverlay(snapshot.attempts) : ''}
      </main>`;

    this.bindEvents();
  }

  private renderTools(): string {
    const locked = this.isInputLocked() || this.session.complete || this.session.failed;
    const freezeTool = this.mode === 'timed' ? `<button class="memory-tool" data-memory-freeze ${this.session.freezeTimeRemaining <= 0 || locked ? 'disabled' : ''}>
        ${FREEZE_ICON}<span>تجميد الوقت</span><b>${this.session.freezeTimeRemaining}</b>
      </button>` : '';
    return `<section class="memory-tools ${this.mode === 'timed' ? '' : 'memory-tools-normal'}" aria-label="أدوات اللعبة">
      <button class="memory-tool" data-memory-hint ${this.session.hintsRemaining <= 0 || locked ? 'disabled' : ''}>
        ${HINT_ICON}<span>تلميح</span><b>${this.session.hintsRemaining}</b>
      </button>
      <button class="memory-tool" data-memory-peek ${this.session.quickPeeksRemaining <= 0 || locked ? 'disabled' : ''}>
        ${PEEK_ICON}<span>كشف سريع</span><b>${this.session.quickPeeksRemaining}</b>
      </button>
      ${freezeTool}
    </section>`;
  }

  private renderFailureOverlay(): string {
    return `<div class="memory-fail-overlay" role="dialog" aria-modal="true" aria-label="انتهاء الوقت">
      <section class="memory-fail-card">
        <span class="memory-fail-emblem" aria-hidden="true">${HINT_ICON}</span>
        <p class="eyebrow">انتهى التحدي</p>
        <h2>الوقت خلص!</h2>
        <p>المرحلة دي محتاجة محاولة جديدة. كل الأزواج اللي اتجمعت هتبدأ من الأول.</p>
        <button type="button" class="primary-button" data-memory-retry>إعادة المحاولة</button>
        <button type="button" class="secondary-button" data-memory-home-win>الرئيسية</button>
      </section>
    </div>`;
  }

  private renderCompleteOverlay(attempts: number): string {
    const stars = calculateMemoryStars(this.mode, this.level.pairCount, attempts, this.session.elapsedMs);
    const nextLabel = this.level.id >= MEMORY_MAX_STAGE ? 'رجوع لقائمة المراحل' : 'المرحلة اللي بعدها';
    const recordText = this.isNewBest ? 'رقم قياسي جديد!' : this.bestRecord ? 'أحسن نتيجة ليكي محفوظة.' : 'اتحفظت نتيجتك على الجهاز.';
    const timeText = this.mode === 'timed' ? `<span>${this.formatTime(this.session.elapsedMs)}</span>` : '';
    return `<div class="memory-win-overlay" role="dialog" aria-modal="true" aria-label="إكمال المرحلة">
      <section class="memory-win-card">
        <span class="memory-win-flower" aria-hidden="true">${memoryCardArt('flower')}</span>
        <p class="eyebrow">الحديقة ازدهرت!</p>
        <h2>كل الأزواج اتجمعت!</h2>
        <div class="memory-win-stars" aria-label="${stars} نجوم">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div>
        <p>محاولاتك: ${attempts} ${timeText}</p>
        <p class="memory-record-note">${recordText}</p>
        <button type="button" class="primary-button" data-memory-next>${nextLabel}</button>
        <button type="button" class="secondary-button" data-memory-home-win>الرجوع للرئيسية</button>
      </section>
    </div>`;
  }

  private bindEvents(): void {
    this.root.querySelector('[data-memory-home]')?.addEventListener('click', () => {
      this.flushSave();
      audio.play('tap');
      this.actions.onHome();
    });
    this.root.querySelector('[data-memory-stages]')?.addEventListener('click', () => {
      this.flushSave();
      audio.play('tap');
      this.actions.onStages(this.mode);
    });
    this.root.querySelector('[data-memory-retry]')?.addEventListener('click', () => this.retryStage());
    this.root.querySelector('[data-memory-next]')?.addEventListener('click', () => {
      if (this.paused || this.disposed) return;
      audio.play('open');
      if (this.level.id >= MEMORY_MAX_STAGE) this.actions.onStages(this.mode);
      else this.actions.onNext(this.level.id + 1, this.mode);
    });
    this.root.querySelector('[data-memory-home-win]')?.addEventListener('click', () => {
      this.flushSave();
      this.actions.onHome();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-memory-card]').forEach(button => {
      button.addEventListener('click', () => {
        const id = Number(button.dataset.memoryCard);
        this.tapCard(id);
      });
    });
    this.root.querySelector('[data-memory-hint]')?.addEventListener('click', () => this.useHint());
    this.root.querySelector('[data-memory-peek]')?.addEventListener('click', () => this.useQuickPeek());
    this.root.querySelector('[data-memory-freeze]')?.addEventListener('click', () => this.useFreeze());
  }

  private tapCard(cardId: number): void {
    if (this.isInputLocked() || this.session.complete || this.session.failed) return;
    const result = this.engine.tap(cardId);
    if (result.kind === 'ignored') return;
    if (this.mode === 'timed' && !this.session.timerStarted) {
      this.session.timerStarted = true;
      this.startClock();
    }
    audio.play('tap');

    if (result.kind === 'mismatch') {
      this.feedback('مش نفس الرسمة، حاولي تفتكري مكان كل واحدة.');
      this.mismatchTimer = window.setTimeout(() => {
        this.mismatchTimer = null;
        this.engine.resolveMismatch();
        this.persist();
        this.syncCardUi();
        this.syncToolsUi();
      }, MISMATCH_DELAY);
    } else if (result.kind === 'match') {
      audio.play('open');
      this.feedback('لقينا زوج متطابق! كمّلي.');
    } else if (result.kind === 'complete') {
      this.finishStage();
    } else {
      this.feedback('اختاري البطاقة اللي شبهها.');
    }

    this.persist();
    if (result.kind === 'complete') {
      this.render();
    } else {
      this.syncCardUi();
      this.syncToolsUi();
    }
  }

  private useHint(): void {
    if (this.session.hintsRemaining <= 0 || this.isInputLocked() || this.session.complete || this.session.failed) return;
    const snapshot = this.engine.snapshot();
    const alreadyOpen = snapshot.revealedIds[0];
    const availablePair = this.level.cards.find(card =>
      !this.engine.isMatched(card.pairId) && (alreadyOpen === undefined || card.id !== alreadyOpen)
    );
    if (!availablePair) return;
    const pairCards = this.level.cards.filter(card => card.pairId === availablePair.pairId);
    if (pairCards.length !== 2) return;
    this.session.hintsRemaining--;
    this.showPreview(pairCards.map(card => card.id), HINT_PREVIEW_DELAY);
    audio.play('open');
    this.persist();
    this.syncCardUi();
    this.syncToolsUi();
  }

  private useQuickPeek(): void {
    if (this.session.quickPeeksRemaining <= 0 || this.isInputLocked() || this.session.complete || this.session.failed) return;
    const snapshot = this.engine.snapshot();
    const matched = new Set(snapshot.matchedPairIds);
    const available = this.level.cards.filter(card => !matched.has(card.pairId)).map(card => card.id);
    this.session.quickPeeksRemaining--;
    this.showPreview(available, QUICK_PEEK_DELAY);
    audio.play('open');
    this.persist();
    this.syncCardUi();
    this.syncToolsUi();
  }

  private useFreeze(): void {
    if (this.mode !== 'timed' || this.session.freezeTimeRemaining <= 0 || this.session.complete || this.session.failed || this.isInputLocked()) return;
    this.session.freezeTimeRemaining--;
    this.session.freezeMs = Math.min(10_000, this.session.freezeMs + FREEZE_DURATION);
    audio.play('save');
    this.feedback('الوقت متجمّد، خدي وقتك في اللعب.');
    this.persist();
    this.syncToolsUi();
  }

  private showPreview(cardIds: number[], duration: number): void {
    this.clearPreview();
    this.previewCardIds = new Set(cardIds);
    this.previewTimer = window.setTimeout(() => {
      this.previewTimer = null;
      this.previewCardIds.clear();
      this.syncCardUi();
      this.syncToolsUi();
    }, duration);
    this.syncCardUi();
    this.syncToolsUi();
  }

  private clearPreview(): void {
    if (this.previewTimer !== null) window.clearTimeout(this.previewTimer);
    this.previewTimer = null;
    this.previewCardIds.clear();
  }

  private syncCardUi(): void {
    const snapshot = this.engine.snapshot();
    const revealed = new Set(snapshot.revealedIds);
    const matched = new Set(snapshot.matchedPairIds);
    const cardsById = new Map(this.level.cards.map(card => [card.id, card]));
    const locked = this.isInputLocked() || this.session.complete || this.session.failed;

    this.root.querySelectorAll<HTMLButtonElement>('[data-memory-card]').forEach(button => {
      const card = cardsById.get(Number(button.dataset.memoryCard));
      if (!card) {
        button.disabled = true;
        return;
      }
      const isMatched = matched.has(card.pairId);
      const isRevealed = revealed.has(card.id);
      const isPreview = this.previewCardIds.has(card.id);
      const visible = isMatched || isRevealed || isPreview;

      button.classList.toggle('is-visible', visible);
      button.classList.toggle('is-matched', isMatched);
      button.classList.toggle('is-preview', isPreview && !isMatched);
      button.setAttribute('aria-label', `${isMatched ? 'زوج مكتمل' : visible ? 'بطاقة مكشوفة' : 'بطاقة مخفية'} رقم ${card.id + 1}`);
      button.setAttribute('aria-pressed', String(visible));
      button.disabled = isMatched || locked;
    });

    const pairs = this.root.querySelector<HTMLElement>('#memory-pairs');
    const attempts = this.root.querySelector<HTMLElement>('#memory-attempts');
    if (pairs) pairs.textContent = String(snapshot.matchedPairIds.length);
    if (attempts) attempts.textContent = String(snapshot.attempts);
  }

  private syncToolsUi(): void {
    const locked = this.isInputLocked() || this.session.complete || this.session.failed;
    const tools: Array<{ selector: string; remaining: number }> = [
      { selector: '[data-memory-hint]', remaining: this.session.hintsRemaining },
      { selector: '[data-memory-peek]', remaining: this.session.quickPeeksRemaining },
      { selector: '[data-memory-freeze]', remaining: this.session.freezeTimeRemaining }
    ];

    for (const tool of tools) {
      const button = this.root.querySelector<HTMLButtonElement>(tool.selector);
      if (!button) continue;
      button.disabled = tool.remaining <= 0 || locked;
      const count = button.querySelector('b');
      if (count) count.textContent = String(tool.remaining);
    }
  }

  private isInputLocked(): boolean {
    return this.paused || this.disposed || this.mismatchTimer !== null || this.previewTimer !== null;
  }

  private finishStage(): void {
    if (this.session.complete || this.session.failed) return;
    this.tickClock();
    if (this.session.failed) return;
    this.session.complete = true;
    this.session.revealedCardIds = [];
    const snapshot = this.engine.snapshot();
    const stars = calculateMemoryStars(this.mode, this.level.pairCount, snapshot.attempts, this.session.elapsedMs);
    progress.completeStage('memory-garden', this.level.id);
    const result = saveMemoryBestRecord({
      stage: this.level.id,
      mode: this.mode,
      stars,
      attempts: snapshot.attempts,
      elapsedMs: this.session.elapsedMs
    });
    this.bestRecord = result.record;
    this.isNewBest = result.isNewBest;
    this.stopClock();
    audio.play('success');
    this.feedback('المرحلة اتكملت!');
  }

  private startClock(): void {
    if (this.mode !== 'timed' || !this.session.timerStarted || this.session.complete || this.session.failed || this.paused || this.disposed || this.clockTimer !== null) return;
    this.lastTickAt = Date.now();
    this.lastPersistAt = this.lastTickAt;
    this.clockTimer = window.setInterval(() => this.tickClock(), 250);
  }

  private tickClock(): void {
    if (this.clockTimer === null || this.paused || !this.session.timerStarted || this.session.complete || this.session.failed) return;
    const now = Date.now();
    const delta = Math.max(0, now - this.lastTickAt);
    this.lastTickAt = now;
    if (this.session.freezeMs > 0) {
      const consumed = Math.min(delta, this.session.freezeMs);
      this.session.freezeMs -= consumed;
      this.session.elapsedMs += delta - consumed;
    } else {
      this.session.elapsedMs += delta;
    }

    const timeLimit = getMemoryTimedLimitMs(this.level.pairCount);
    if (this.session.elapsedMs >= timeLimit) {
      this.session.elapsedMs = timeLimit;
      this.expireStage();
      return;
    }
    const timer = this.root.querySelector<HTMLElement>('#memory-timer');
    if (timer) timer.textContent = this.formatTime(timeLimit - this.session.elapsedMs);
    if (now - this.lastPersistAt >= 1000) {
      this.lastPersistAt = now;
      this.persist();
    }
  }

  private expireStage(): void {
    if (this.session.complete || this.session.failed) return;
    this.session.failed = true;
    this.stopClock();
    this.clearMismatchTimer();
    this.clearPreview();
    if (this.engine.snapshot().phase === 'resolving') this.engine.resolveMismatch();
    this.feedback('الوقت خلص. أعيدي التحدي وجربي تكملي قبل ما العداد يخلص.');
    this.persist();
    this.render();
  }

  private retryStage(): void {
    if (this.paused || this.disposed || !this.session.failed) return;
    this.stopClock();
    this.clearMismatchTimer();
    this.clearPreview();
    this.engine.restore({ revealedIds: [], matchedPairIds: [], attempts: 0 });
    this.session = createMemorySession(this.level, this.mode);
    this.isNewBest = false;
    audio.play('open');
    this.persist();
    this.render();
  }

  private stopClock(): void {
    if (this.clockTimer === null) return;
    window.clearInterval(this.clockTimer);
    this.clockTimer = null;
  }

  private clearMismatchTimer(): void {
    if (this.mismatchTimer !== null) window.clearTimeout(this.mismatchTimer);
    this.mismatchTimer = null;
  }

  private persist(): void {
    if (this.disposed) return;
    const snapshot = this.engine.snapshot();
    this.session.matchedPairIds = snapshot.matchedPairIds;
    this.session.revealedCardIds = snapshot.phase === 'one-open' ? snapshot.revealedIds : [];
    this.session.attempts = snapshot.attempts;
    this.session.complete = this.session.complete || snapshot.phase === 'complete';
    saveMemorySession(this.session);
  }

  private feedback(message: string): void {
    const element = this.root.querySelector<HTMLElement>('#memory-feedback');
    if (element) element.textContent = message;
  }

  private formatTime(milliseconds: number): string {
    const seconds = Math.floor(Math.max(0, milliseconds) / 1000);
    const minutes = Math.floor(seconds / 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  }
}
