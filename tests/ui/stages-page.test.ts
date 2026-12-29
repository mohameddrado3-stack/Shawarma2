import { describe, expect, it } from 'vitest';
import { getStagePageBounds } from '../../src/ui/pages/stages-page';

describe('Stage list pagination', () => {
  it('renders large bonus stage ranges in pages of at most 100', () => {
    expect(getStagePageBounds(10_000, 0)).toEqual({
      page: 0, totalPages: 100, startStage: 1, endStage: 100
    });
    expect(getStagePageBounds(10_000, 99)).toEqual({
      page: 99, totalPages: 100, startStage: 9901, endStage: 10_000
    });
  });

  it('clamps invalid page requests and handles empty or short games', () => {
    expect(getStagePageBounds(18, 99)).toEqual({
      page: 0, totalPages: 1, startStage: 1, endStage: 18
    });
    expect(getStagePageBounds(0, 0)).toEqual({
      page: 0, totalPages: 1, startStage: 0, endStage: 0
    });
    expect(getStagePageBounds(250, -5).startStage).toBe(1);
  });
});
