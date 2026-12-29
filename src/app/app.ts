import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { games } from '../data/games';
import { GAME_STAGE_LIMITS } from '../data/game-limits';
import { audio } from '../core/audio-manager';
import { progress } from '../core/progress-manager';
import { lifecycle } from './lifecycle';
import { Router, type AppRoute } from './router';
import { ScreenManager } from '../core/screen-manager';
import { homePage, startHomeCountdown } from '../ui/pages/home-page';
import { splashPage } from '../ui/pages/splash-page';
import { gamePage } from '../ui/pages/game-page';
import { stagesPage } from '../ui/pages/stages-page';
import { settingsPage } from '../ui/pages/settings-page';
import { letterPage } from '../ui/pages/letter-page';
import type { ArtStudio } from '../games/art-studio/art-studio';
import type { MemoryGardenGame } from '../games/memory-garden/memory-garden';
import { showToast } from '../ui/notifications/toast';
import type { MemoryMode } from '../games/memory-garden/types';

export class App {
  private readonly router = new Router();
  private readonly screens: ScreenManager;
  private welcomeTimer = 0;
  private artStudio: ArtStudio | null = null;
  private memoryGarden: MemoryGardenGame | null = null;
  private lastHomeBackAt = 0;
  private renderGeneration = 0;
  private artStudioLoading = false;

  constructor(private readonly root: HTMLElement) {
    this.screens = new ScreenManager(root);
  }

  start(): void {
    this.screens.render(splashPage);
    this.router.subscribe(route => {
      try {
        this.render(route);
      } catch (error) {
        console.error('Unable to render the requested screen.', error);
        this.showStartupError();
      }
    });
    lifecycle.subscribe(event => {
      if (event === 'pause') {
        audio.pause();
        void this.artStudio?.pause().catch(() => showToast('تعذر إكمال حفظ الرسم قبل التعليق.'));
        this.memoryGarden?.pause();
      }
      if (event === 'resume') {
        audio.resume();
        this.artStudio?.resume();
        this.memoryGarden?.resume();
      }
    });
    lifecycle.start();
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        lifecycle.syncNativeState(isActive);
      }).catch(error => {
        console.warn('Unable to subscribe to native app state changes.', error);
      });
      void CapacitorApp.addListener('backButton', () => { void this.handleAndroidBack(); })
        .catch(() => showToast('تعذر تفعيل زر الرجوع في الجهاز.'));
    }

    window.setTimeout(() => {
      this.router.initialize();
      this.showWelcome();
    }, 520);
  }

  private async handleAndroidBack(): Promise<void> {
    const challengeOverlay = this.root.querySelector<HTMLElement>('[data-art-challenge-overlay]');
    if (challengeOverlay) {
      challengeOverlay.querySelector<HTMLButtonElement>('[data-art-challenge-close]')?.click();
      return;
    }

    const galleryBack = this.root.querySelector<HTMLButtonElement>('[data-gallery-back]');
    if (galleryBack) {
      galleryBack.click();
      return;
    }

    if (this.artStudio) {
      try {
        await this.artStudio.flushAutosave();
      } catch {
        showToast('مش قادرين نحفظ الرسمة؛ فضّلي في الاستوديو وجربي تحفظيها.');
        return;
      }
    }

    if (this.router.back()) {
      this.lastHomeBackAt = 0;
      return;
    }

    if (this.router.getRoute().name !== 'home') {
      this.router.home();
      this.lastHomeBackAt = 0;
      return;
    }

    const now = Date.now();
    if (now - this.lastHomeBackAt <= 1800) {
      this.lastHomeBackAt = 0;
      void CapacitorApp.exitApp();
      return;
    }
    this.lastHomeBackAt = now;
    showToast('اضغطي رجوع مرة كمان للخروج.');
  }

  private renderGameLoading(title: string, stage: number): string {
    return `<div class="status-block" id="game-loading" role="status" aria-live="polite">
      <span class="status-line" aria-hidden="true"><i></i></span>
      <strong>بنجهز ${title}</strong>
      <small>بنفتح المرحلة ${stage}.</small>
    </div>`;
  }

  private showGameLoadError(generation: number, message: string): void {
    if (generation !== this.renderGeneration) return;
    const loading = this.root.querySelector<HTMLElement>('#game-loading');
    if (!loading) return;
    loading.classList.add('has-error');
    loading.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = message;
    const hint = document.createElement('small');
    hint.textContent = 'لو اتكررت، اقفلي التطبيق وافتحيه تاني.';
    const home = document.createElement('button');
    home.type = 'button';
    home.className = 'secondary-button';
    home.textContent = 'الرجوع للرئيسية';
    home.addEventListener('click', () => this.router.home(), { once: true });
    loading.append(title, hint, home);
  }

  private render(route: AppRoute): void {
    const renderGeneration = ++this.renderGeneration;
    window.clearTimeout(this.welcomeTimer);
    if (this.artStudio) {
      this.artStudio.destroy();
      this.artStudio = null;
    }
    if (this.memoryGarden) {
      this.memoryGarden.destroy();
      this.memoryGarden = null;
    }

    let page: () => string = homePage;
    let memoryGardenStage: number | null = null;
    let memoryGardenMode: MemoryMode = 'normal';
    if (route.name === 'home') audio.playScene('home');
    if (route.name === 'settings') page = settingsPage;
    if (route.name === 'letter') page = letterPage;

    if (route.name === 'game') {
      const game = games.find(item => item.id === route.gameId);
      if (game) audio.playScene(game.id);
      if (game?.id === 'memory-garden' && route.stage !== undefined) {
        memoryGardenStage = route.stage;
        memoryGardenMode = route.mode === 'timed' ? 'timed' : 'normal';
        page = () => `<main class="screen memory-garden-screen" id="memory-garden-root">${this.renderGameLoading('حديقة الذاكرة', memoryGardenStage!)}</main>`;
      } else {
        page = game ? () => gamePage(game) : homePage;
      }
    }

    if (route.name === 'stages') {
      const game = games.find(item => item.id === route.gameId);
      if (game) audio.playScene(game.id);
      page = game ? () => stagesPage(game, route.mode ?? 'normal', route.page ?? 0) : homePage;
    }

    this.screens.render(page);
    this.bindNavigation();
    if (route.name === 'home') startHomeCountdown();
    if (memoryGardenStage !== null) {
      const stage = memoryGardenStage;
      const mode = memoryGardenMode;
      void import('../games/memory-garden/memory-garden').then(({ MemoryGardenGame: Game }) => {
        if (renderGeneration !== this.renderGeneration) return;
        this.memoryGarden = new Game(this.root, stage, mode, {
          onHome: () => this.router.home(),
          onStages: selectedMode => this.router.navigate({ name: 'stages', gameId: 'memory-garden', mode: selectedMode }),
          onNext: (nextStage, nextMode) => this.router.navigate({ name: 'game', gameId: 'memory-garden', stage: nextStage, mode: nextMode })
        });
        this.memoryGarden.mount();
      }).catch(() => this.showGameLoadError(renderGeneration, 'مش قادرين نفتح حديقة الذاكرة دلوقتي.'));
    }
    if (route.name === 'settings') this.bindSettings();
  }

  private bindNavigation(): void {
    this.root.querySelectorAll<HTMLElement>('[data-go-home]').forEach(button => {
      button.addEventListener('click', () => {
        audio.play('tap');
        this.router.home();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-scroll-games]').forEach(button => {
      button.addEventListener('click', () => {
        audio.play('tap');
        const firstPoster = this.root.querySelector<HTMLElement>('.poster');
        if (firstPoster) firstPoster.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-go-letter]').forEach(button => {
      button.addEventListener('click', () => {
        audio.play('tap');
        this.router.navigate({ name: 'letter' });
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-go-settings]').forEach(button => {
      button.addEventListener('click', () => {
        audio.play('tap');
        this.router.navigate({ name: 'settings' });
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-open-game]').forEach(button => {
      button.addEventListener('click', () => {
        const game = games.find(item => item.id === button.dataset.openGame);
        if (!game) return;
        progress.markVisited(game.id);
        audio.play('open');
        this.router.navigate({ name: 'game', gameId: game.id });
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-memory-mode-select]').forEach(button => {
      button.addEventListener('click', () => {
        const mode = button.dataset.memoryModeSelect === 'timed' ? 'timed' : 'normal';
        audio.play('tap');
        this.router.navigate({ name: 'stages', gameId: 'memory-garden', mode });
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-play-memory-stage]').forEach(button => {
      button.addEventListener('click', () => {
        const stage = Number(button.dataset.playMemoryStage);
        if (!Number.isSafeInteger(stage) || stage < 1 || stage > GAME_STAGE_LIMITS['memory-garden']) return;
        const mode = button.dataset.memoryMode === 'timed' ? 'timed' : 'normal';
        audio.play('open');
        this.router.navigate({ name: 'game', gameId: 'memory-garden', stage, mode });
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-stage-page]').forEach(button => {
      button.addEventListener('click', () => {
        const gameId = button.dataset.stageGame;
        const page = Number(button.dataset.stagePage);
        const game = games.find(item => item.id === gameId);
        if (!game || !Number.isSafeInteger(page) || page < 0) return;
        const mode = button.dataset.stageMode === 'timed' ? 'timed' : 'normal';
        const nextRoute: AppRoute = game.id === 'memory-garden'
          ? { name: 'stages', gameId: game.id, mode, page }
          : { name: 'stages', gameId: game.id, page };
        this.router.replace(nextRoute);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-art-open]').forEach(button => {
      button.addEventListener('click', () => {
        audio.play('open');
        this.openArtStudio(false);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-art-challenges-open]').forEach(button => {
      button.addEventListener('click', () => {
        audio.play('open');
        this.openArtStudio(false, true);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-art-gallery]').forEach(button => {
      button.addEventListener('click', () => {
        audio.play('open');
        this.openArtStudio(true);
      });
    });
  }

  private async openArtStudio(openGallery: boolean, openChallenges = false): Promise<void> {
    if (this.artStudioLoading || this.artStudio) return;
    this.artStudioLoading = true;
    const renderGeneration = this.renderGeneration;
    audio.playScene('art-studio');
    try {
      const { ArtStudio: Studio } = await import('../games/art-studio/art-studio');
      if (renderGeneration !== this.renderGeneration) return;
      this.artStudio = new Studio(this.root, () => this.router.home());
      this.artStudio.mount(openGallery);
      if (openChallenges) this.artStudio.openChallenges();
    } catch {
      if (renderGeneration === this.renderGeneration) showToast('مش قادرين نفتح استوديو الرسم دلوقتي.');
    } finally {
      this.artStudioLoading = false;
    }
  }

  private bindSettings(): void {
    const music = this.root.querySelector<HTMLInputElement>('#music-volume');
    const effects = this.root.querySelector<HTMLInputElement>('#effects-volume');
    const musicOutput = this.root.querySelector<HTMLOutputElement>('#music-output');
    const effectsOutput = this.root.querySelector<HTMLOutputElement>('#effects-output');
    const muteButton = this.root.querySelector<HTMLButtonElement>('#mute-toggle');

    music?.addEventListener('input', () => {
      audio.setMusicVolume(Number(music.value) / 100);
      if (musicOutput) musicOutput.value = music.value + '%';
    });
    effects?.addEventListener('input', () => {
      audio.setEffectsVolume(Number(effects.value) / 100);
      if (effectsOutput) effectsOutput.value = effects.value + '%';
      audio.play('tap');
    });
    muteButton?.addEventListener('click', () => {
      const muted = audio.toggleMute();
      muteButton.textContent = muted ? 'تشغيل الصوت' : 'كتم كل الأصوات';
      muteButton.classList.toggle('is-muted', muted);
      muteButton.setAttribute('aria-pressed', String(muted));
    });
  }

  private showStartupError(): void {
    this.screens.render(() => `
      <main class="boot" role="alert">
        <h1>حصلت مشكلة في فتح الشاشة</h1>
        <small>اقفلي التطبيق وافتحيه تاني. لو المشكلة اتكررت، ابعتي لنا لقطة للشاشة.</small>
        <button class="btn btn--primary" id="startup-retry" type="button" style="margin-top:var(--s7);min-width:200px">إعادة المحاولة</button>
      </main>`);
    this.root.querySelector<HTMLButtonElement>('#startup-retry')
      ?.addEventListener('click', () => window.location.reload(), { once: true });
  }

  private showWelcome(): void {
    const welcome = this.root.querySelector<HTMLElement>('#welcome');
    if (!welcome) return;
    welcome.classList.add('is-visible');
    this.welcomeTimer = window.setTimeout(() => welcome.classList.remove('is-visible'), 3000);
  }
}
