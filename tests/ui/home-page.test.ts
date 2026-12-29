import { describe, expect, it } from 'vitest';
import { homePage } from '../../src/ui/pages/home-page';
import { splashPage } from '../../src/ui/pages/splash-page';

describe('clean white app identity', () => {
  it('renders only the two retained games without village, snow, or winter artwork', () => {
    const markup = homePage();
    expect(markup).toContain('modern-home');
    expect(markup).toContain('data-open-game=\"art-studio\"');
    expect(markup).toContain('data-open-game=\"memory-garden\"');
    expect(markup).not.toContain('ball-sort');
    expect(markup).not.toContain('arrow-puzzle');
    expect((markup.match(/data-open-game=/g) ?? [])).toHaveLength(2);
    expect(markup).not.toContain('winter-world');
    expect(markup).not.toContain('data-winter-snow');
    expect(markup).not.toContain('قرية');
    expect(markup).not.toContain('مملكة جليدية');
  });

  it('uses a short clean splash with no village or endless fake progress copy', () => {
    const markup = splashPage();
    expect(markup).toContain('clean-splash');
    expect(markup).toContain('لعبتين مختلفتين');
    expect(markup).not.toContain('winter-world');
    expect(markup).not.toContain('قرية');
  });
});
