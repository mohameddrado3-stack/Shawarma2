import { animations } from './animation-manager';

export type ScreenRenderer = () => string;

export class ScreenManager {
  private renderVersion = 0;

  constructor(private readonly root: HTMLElement) {}

  render(renderer: ScreenRenderer): void {
    const version = ++this.renderVersion;
    this.root.innerHTML = renderer();
    const current = this.root.firstElementChild;
    if (current instanceof HTMLElement) {
      requestAnimationFrame(() => {
        if (version === this.renderVersion) void animations.enter(current);
      });
    }
  }

  renderImmediately(renderer: ScreenRenderer): void {
    this.renderVersion += 1;
    this.root.innerHTML = renderer();
  }
}