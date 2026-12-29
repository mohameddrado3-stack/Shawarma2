import type { MemoryCard, MemoryGardenLevel } from '../types';
import { GAME_STAGE_LIMITS } from '../../../data/game-limits';

export const MEMORY_SYMBOLS = [
  'flower', 'butterfly', 'moon', 'bird', 'star', 'mushroom',
  'cat', 'leaf', 'berry', 'cloud', 'shell', 'sun'
] as const;

export const MEMORY_TOOL_USES = 2;
export const MEMORY_STAGE_RAMP_END = 18;
export const MEMORY_AUDIT_STAGE_COUNT = 100;
export const MEMORY_MAX_STAGE = GAME_STAGE_LIMITS['memory-garden'];

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target]!, result[index]!];
  }
  return result;
}

export function getMemoryPairCount(stage: number): number {
  if (!Number.isSafeInteger(stage) || stage < 1 || stage > MEMORY_MAX_STAGE) {
    throw new RangeError('رقم المرحلة لازم يكون عدد صحيح موجب.');
  }
  return Math.min(12, 4 + Math.floor((stage - 1) / 2));
}

export function getMemoryGardenLevel(stage: number): MemoryGardenLevel {
  const pairCount = getMemoryPairCount(stage);
  const random = seededRandom(stage * 104729 + 0x51A7);
  const selectedSymbols = shuffle([...MEMORY_SYMBOLS], random).slice(0, pairCount);
  const cards: MemoryCard[] = [];
  selectedSymbols.forEach((symbol, pairId) => {
    cards.push({ id: pairId * 2, pairId, symbol });
    cards.push({ id: pairId * 2 + 1, pairId, symbol });
  });

  return {
    id: stage,
    pairCount,
    cards: shuffle(cards, random),
    layoutVariant: (stage - 1) % 4
  };
}

export function validateMemoryGardenLevel(level: MemoryGardenLevel): string[] {
  const errors: string[] = [];
  if (!Number.isSafeInteger(level.id) || level.id < 1) errors.push('رقم المرحلة غير صحيح.');
  if (!Number.isInteger(level.pairCount) || level.pairCount < 4 || level.pairCount > 12) {
    errors.push('عدد الأزواج لازم يكون من 4 لـ 12.');
  }
  if (!Number.isInteger(level.layoutVariant) || level.layoutVariant < 0 || level.layoutVariant > 3) {
    errors.push('تخطيط البطاقات خارج القوالب المتاحة.');
  }
  if (!Array.isArray(level.cards) || level.cards.length !== level.pairCount * 2) {
    errors.push('عدد البطاقات مش مطابق لعدد الأزواج.');
    return errors;
  }

  const ids = new Set<number>();
  const counts = new Map<number, number>();
  const symbolsByPair = new Map<number, string>();
  const pairBySymbol = new Map<string, number>();

  for (const card of level.cards) {
    if (!Number.isSafeInteger(card.id) || card.id < 0 || ids.has(card.id)) errors.push('فيه رقم بطاقة مكرر أو غير صحيح.');
    ids.add(card.id);
    if (!Number.isInteger(card.pairId) || card.pairId < 0 || card.pairId >= level.pairCount) {
      errors.push('معرّف زوج غير صحيح.');
      continue;
    }
    counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1);
    const knownSymbol = symbolsByPair.get(card.pairId);
    if (knownSymbol !== undefined && knownSymbol !== card.symbol) errors.push('البطاقتين في الزوج لازم يكون ليهم نفس الرسم.');
    symbolsByPair.set(card.pairId, card.symbol);
    const knownPair = pairBySymbol.get(card.symbol);
    if (knownPair !== undefined && knownPair !== card.pairId) errors.push('نفس الرسمة مستخدمة لأكتر من زوج.');
    pairBySymbol.set(card.symbol, card.pairId);
    if (!(MEMORY_SYMBOLS as readonly string[]).includes(card.symbol)) errors.push('رمز بطاقة غير معروف.');
  }

  for (let pairId = 0; pairId < level.pairCount; pairId++) {
    if (counts.get(pairId) !== 2) errors.push(`الزوج ${pairId} لازم يظهر مرتين بالضبط.`);
  }
  return errors;
}

export function validateMemoryGardenStages(stageCount = MEMORY_AUDIT_STAGE_COUNT): string[] {
  if (!Number.isSafeInteger(stageCount) || stageCount < 1 || stageCount > MEMORY_MAX_STAGE) {
    throw new RangeError('عدد مراحل المراجعة خارج الحدود.');
  }
  const errors: string[] = [];
  const layouts = new Set<string>();
  for (let stage = 1; stage <= stageCount; stage++) {
    const level = getMemoryGardenLevel(stage);
    for (const issue of validateMemoryGardenLevel(level)) errors.push(`مرحلة ${stage}: ${issue}`);
    const signature = level.cards.map(card => `${card.pairId}:${card.symbol}`).join('|');
    if (layouts.has(signature)) errors.push(`ترتيب مكرر في المرحلة ${stage}.`);
    layouts.add(signature);
  }
  return errors;
}
