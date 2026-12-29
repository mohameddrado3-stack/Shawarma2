/**
 * The letter page.
 *
 * PLACEHOLDER COPY, NOT MOHAMED'S WORDS.
 * He has not dictated a message for منوش yet. This is a warm, safe default that
 * reads like a friend's New Year note - nothing more personal than that. It must
 * be replaced with his own words, approved by him, before the app reaches her.
 * The page says so in small print until that happens, so it cannot ship unnoticed.
 */

export const recipient = 'منوش';

export const letter = {
  opening: 'كل سنة وانتي طيبة يا منوش',
  paragraphs: [
    'عملتلك العالم الصغير ده عشان يبقى عندك حاجة تفتحيها وقت ما تحبي تقعدي لوحدك شوية، أو لما اليوم يطول عليكي.',
    'جواه ألعاب صغيرة، كل واحدة معمولة بحاجة مختلفة: واحدة عايزة تفكير، وواحدة عايزة إبداع، وواحدة عايزة تنسي الوقت.',
    'مش لازم تخلصيها كلها. خدي راحتك، والعبيهم على مزاجك.',
  ],
  closing: 'وكل سنة وانتي بخير',
  signature: 'محمد',
} as const;

/** Shown in small print on the letter page while the copy above is unapproved. */
export const letterIsPlaceholder = true;
