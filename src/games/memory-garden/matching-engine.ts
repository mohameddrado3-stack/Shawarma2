import type { MatchSnapshot, MemoryCard } from './types';

export type CardTapResult =
  | { kind: 'ignored' }
  | { kind: 'first'; cardId: number }
  | { kind: 'match'; pairId: number }
  | { kind: 'mismatch'; cardIds: [number, number] }
  | { kind: 'complete'; pairId: number };

export class MatchingEngine {
  private readonly cardsById: Map<number, MemoryCard>;
  private readonly totalPairs: number;
  private revealedIds: number[] = [];
  private matchedPairIds = new Set<number>();
  private attempts = 0;
  private phase: MatchSnapshot['phase'] = 'ready';

  constructor(cards: MemoryCard[]) {
    if (cards.length < 2 || cards.length % 2 !== 0) throw new Error('لوحة الذاكرة لازم تحتوي أزواج كاملة.');
    this.cardsById = new Map();
    const pairCounts = new Map<number, number>();
    for (const card of cards) {
      if (this.cardsById.has(card.id)) throw new Error('رقم بطاقة مكرر.');
      this.cardsById.set(card.id, card);
      pairCounts.set(card.pairId, (pairCounts.get(card.pairId) ?? 0) + 1);
    }
    if ([...pairCounts.values()].some(count => count !== 2)) {
      throw new Error('كل زوج لازم يحتوي بطاقتين بالضبط.');
    }
    this.totalPairs = pairCounts.size;
  }

  tap(cardId: number): CardTapResult {
    const card = this.cardsById.get(cardId);
    if (!card || this.phase === 'resolving' || this.phase === 'complete') return { kind: 'ignored' };
    if (this.revealedIds.includes(cardId) || this.matchedPairIds.has(card.pairId)) return { kind: 'ignored' };

    if (this.revealedIds.length === 0) {
      this.revealedIds = [cardId];
      this.phase = 'one-open';
      return { kind: 'first', cardId };
    }

    const firstCardId = this.revealedIds[0]!;
    const firstCard = this.cardsById.get(firstCardId);
    if (!firstCard) {
      this.revealedIds = [cardId];
      this.phase = 'one-open';
      return { kind: 'first', cardId };
    }

    this.attempts++;
    if (firstCard.pairId === card.pairId) {
      this.matchedPairIds.add(card.pairId);
      this.revealedIds = [];
      if (this.matchedPairIds.size === this.totalPairs) {
        this.phase = 'complete';
        return { kind: 'complete', pairId: card.pairId };
      }
      this.phase = 'ready';
      return { kind: 'match', pairId: card.pairId };
    }

    this.revealedIds = [firstCardId, cardId];
    this.phase = 'resolving';
    return { kind: 'mismatch', cardIds: [firstCardId, cardId] };
  }

  resolveMismatch(): boolean {
    if (this.phase !== 'resolving') return false;
    this.revealedIds = [];
    this.phase = 'ready';
    return true;
  }

  restore(snapshot: Partial<MatchSnapshot>): void {
    const matched = Array.isArray(snapshot.matchedPairIds)
      ? snapshot.matchedPairIds.filter(id => Number.isInteger(id) && [...this.cardsById.values()].some(card => card.pairId === id))
      : [];
    this.matchedPairIds = new Set(matched);
    this.attempts = Number.isSafeInteger(snapshot.attempts) ? Math.max(0, Math.min(1_000_000, snapshot.attempts!)) : 0;

    const revealed = Array.isArray(snapshot.revealedIds) ? snapshot.revealedIds : [];
    const first = revealed.length === 1 ? this.cardsById.get(revealed[0]!) : undefined;
    this.revealedIds = first && !this.matchedPairIds.has(first.pairId) ? [first.id] : [];
    this.phase = this.matchedPairIds.size === this.totalPairs
      ? 'complete'
      : this.revealedIds.length === 1 ? 'one-open' : 'ready';
  }

  snapshot(): MatchSnapshot {
    return {
      revealedIds: [...this.revealedIds],
      matchedPairIds: [...this.matchedPairIds].sort((a, b) => a - b),
      attempts: this.attempts,
      phase: this.phase
    };
  }

  isMatched(pairId: number): boolean {
    return this.matchedPairIds.has(pairId);
  }

  get matchedPairs(): number {
    return this.matchedPairIds.size;
  }

  get totalPairCount(): number {
    return this.totalPairs;
  }

  get isComplete(): boolean {
    return this.phase === 'complete';
  }
}
