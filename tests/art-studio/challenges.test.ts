import { describe, expect, it } from 'vitest';
import {
  ART_STUDIO_CHALLENGES,
  getArtStudioChallenge,
  validateArtStudioChallenges,
  hasCompleteChallengeChecklist
} from '../../src/games/art-studio/levels/challenges';

describe('Art Studio challenge levels', () => {
  it('contains 20 authored and individually validated challenges', () => {
    expect(ART_STUDIO_CHALLENGES).toHaveLength(20);
    expect(validateArtStudioChallenges()).toEqual([]);
    expect(new Set(ART_STUDIO_CHALLENGES.map(item => item.id)).size).toBe(20);
    expect(new Set(ART_STUDIO_CHALLENGES.map(item => item.title)).size).toBe(20);

    for (const challenge of ART_STUDIO_CHALLENGES) {
      expect(challenge.title.trim(), `challenge ${challenge.id} title`).not.toBe('');
      expect(challenge.category.trim(), `challenge ${challenge.id} category`).not.toBe('');
      expect(challenge.brief.trim(), `challenge ${challenge.id} brief`).not.toBe('');
      expect(challenge.checklist.length, `challenge ${challenge.id} criteria`).toBeGreaterThanOrEqual(3);
      expect(challenge.tools.length, `challenge ${challenge.id} tools`).toBeGreaterThan(0);
      expect(challenge.palette.length, `challenge ${challenge.id} palette`).toBeGreaterThanOrEqual(3);
    }
  });

  it('requires every checklist criterion to be explicitly confirmed', () => {
    expect(hasCompleteChallengeChecklist(3, [])).toBe(false);
    expect(hasCompleteChallengeChecklist(3, [0, 1])).toBe(false);
    expect(hasCompleteChallengeChecklist(3, [0, 1, 2])).toBe(true);
    expect(hasCompleteChallengeChecklist(3, [0, 1, 2, 99])).toBe(true);
    expect(hasCompleteChallengeChecklist(3, [0, 0, 1, 1, 99])).toBe(false);
    expect(hasCompleteChallengeChecklist(0, [])).toBe(false);
  });

  it('returns known challenges and rejects unknown ids', () => {
    expect(getArtStudioChallenge(1)?.title).toBe('شروق هادي');
    expect(getArtStudioChallenge(20)?.title).toBe('الغلاف النهائي');
    expect(getArtStudioChallenge(0)).toBeNull();
    expect(getArtStudioChallenge(21)).toBeNull();
  });

  it('follows a clear beginning, intermediate and advanced learning plan', () => {
    expect(ART_STUDIO_CHALLENGES.slice(0, 5).every(item => item.difficulty === 'بداية')).toBe(true);
    expect(ART_STUDIO_CHALLENGES.slice(5, 13).every(item => item.difficulty === 'متوسط')).toBe(true);
    expect(ART_STUDIO_CHALLENGES.slice(13).every(item => item.difficulty === 'متقدم')).toBe(true);
    expect(new Set(ART_STUDIO_CHALLENGES.map(item => item.category)).size).toBeGreaterThanOrEqual(6);
  });
});
