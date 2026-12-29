import { describe, expect, it } from 'vitest';
import { homePage } from '../../src/ui/pages/home-page';
import { splashPage } from '../../src/ui/pages/splash-page';

/**
 * The identity tests. The white "clean" theme was replaced by the icy New Year
 * theme, so these assert the new promise instead of the old one. What stays
 * constant is the roster: exactly the two retained games, and none of the
 * retired ones.
 */
describe('icy new year identity', () => {
  it('renders exactly the two retained games and none of the retired ones', () => {
    const markup = homePage();
    expect(markup).toContain('modern-home');
    expect(markup).toContain('data-open-game="art-studio"');
    expect(markup).toContain('data-open-game="memory-garden"');
    expect(markup).not.toContain('ball-sort');
    expect(markup).not.toContain('arrow-puzzle');
    expect(markup.match(/data-open-game=/g) ?? []).toHaveLength(2);
  });

  it('greets منوش by name and carries the New Year framing', () => {
    const markup = homePage();
    expect(markup).toContain('منوش');
    expect(markup).toContain('رأس السنة');
    expect(markup).toContain('id="countdown-slot"');
  });

  it('never letter-spaces Arabic, which would break the letter joins', () => {
    // A guard against a regression that is invisible in code review and very
    // visible on the phone.
    const markup = homePage();
    expect(markup).not.toMatch(/letter-spacing:\s*[0-9]/);
  });

  it('uses a short splash that is not the retired village copy', () => {
    const markup = splashPage();
    expect(markup).toContain('clean-splash');
    expect(markup).not.toContain('winter-world');
    expect(markup).not.toContain('قرية');
  });
});
