import type { GameId } from '../data/games';
import type { MemoryMode } from '../games/memory-garden/types';

export type AppRoute =
  | { name: 'home' }
  | { name: 'letter' }
  | { name: 'settings' }
  | { name: 'game'; gameId: GameId; stage?: number; mode?: MemoryMode }
  | { name: 'stages'; gameId: GameId; mode?: MemoryMode; page?: number };

export class Router {
  private current: AppRoute = { name: 'home' };
  private readonly history: AppRoute[] = [];
  private readonly listeners = new Set<(route: AppRoute) => void>();

  getRoute(): AppRoute {
    return this.current;
  }

  navigate(route: AppRoute): void {
    if (this.isSameRoute(this.current, route)) return;
    this.history.push(this.current);
    this.current = route;
    this.notify();
  }

  replace(route: AppRoute): void {
    if (this.isSameRoute(this.current, route)) return;
    this.current = route;
    this.notify();
  }

  back(): boolean {
    const previous = this.history.pop();
    if (!previous) return false;
    this.current = previous;
    this.notify();
    return true;
  }

  canGoBack(): boolean {
    return this.history.length > 0;
  }

  subscribe(listener: (route: AppRoute) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Notify subscribers of the initial route after the app shell is mounted. */
  initialize(): void {
    this.notify();
  }

  home(): void {
    this.history.length = 0;
    const route: AppRoute = { name: 'home' };
    if (this.isSameRoute(this.current, route)) return;
    this.current = route;
    this.notify();
  }

  private isSameRoute(first: AppRoute, second: AppRoute): boolean {
    return first.name === second.name &&
      (first.name !== 'game' || second.name === 'game' &&
        first.gameId === second.gameId && first.stage === second.stage && first.mode === second.mode) &&
      (first.name !== 'stages' || second.name === 'stages' &&
        first.gameId === second.gameId && first.mode === second.mode && first.page === second.page);
  }

  private notify(): void {
    this.listeners.forEach(listener => listener(this.current));
  }
}
