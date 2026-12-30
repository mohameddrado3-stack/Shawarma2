import { describe, expect, it } from 'vitest';
import { homePage } from '../../src/ui/pages/home-page';
import { splashPage } from '../../src/ui/pages/splash-page';

/**
 * The identity tests. The UI was rebuilt from the ground up, so these assert the
 * new structure rather than the previous shell's class names. What stays constant
 * is the roster: exactly the two retained games, and none of the retired ones.
 */
describe('the world screen', () => {
  it('offers exactly the two retained games and none of the retired ones', () => {
    const markup = homePage();
    expect(markup).toContain('class="world"');
    expect(markup).toContain('data-open-game="art-studio"');
    expect(markup).toContain('data-open-game="memory-garden"');
    expect(markup).not.toContain('ball-sort');
    expect(markup).not.toContain('arrow-puzzle');
    expect(markup.match(/data-open-game=/g) ?? []).toHaveLength(2);
  });

  it('is one block per idea, not a card grid', () => {
    const markup = homePage();
    // hero panel plus one poster per game: three blocks, stacked.
    expect((markup.match(/class="(hero-panel|poster)"/g) ?? [])).toHaveLength(3);
    expect(markup).not.toContain('game-grid');
    expect(markup).not.toContain('game-card');
  });

  it('greets منوش by name and carries the New Year framing', () => {
    const markup = homePage();
    expect(markup).toContain('منوش');
    expect(markup).toContain('رأس السنة');
    expect(markup).toContain('id="countdown-slot"');
  });

  it('reaches every place from the tab bar', () => {
    const markup = homePage();
    expect(markup).toContain('data-go-home');
    expect(markup).toContain('data-go-settings');
    // the letter page is gone until Mohamed writes his own words
    expect(markup).not.toContain('data-go-letter');
  });

  it('never letter-spaces Arabic, which would break the letter joins', () => {
    // Invisible in code review, very visible on a phone.
    expect(homePage()).not.toMatch(/letter-spacing:\s*[0-9]/);
    expect(splashPage()).not.toMatch(/letter-spacing:\s*[0-9]/);
  });

  it('boots on the new splash, not the retired village copy', () => {
    const markup = splashPage();
    expect(markup).toContain('class="boot"');
    expect(markup).not.toContain('winter-world');
    expect(markup).not.toContain('قرية');
  });
});
