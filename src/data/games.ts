export type GameId = 'art-studio' | 'memory-garden';
export interface GameInfo {
  id: GameId;
  title: string;
  subtitle: string;
  description: string;
  theme: string;
  art: string;
  stageLabel: string;
  plannedStages: number | null;
  order: number;
}
export const games: GameInfo[] = [
  {
    id: 'art-studio', order: 1, title: 'ارسمِي براحتك', subtitle: 'مساحتك وألوانك',
    description: 'استوديو رسم مستقل. ارسمي بحرية، احفظي شغلك، وارجعي كمّلي عليه وقت ما تحبي.',
    theme: 'theme-rose', stageLabel: 'رسم حر + 20 تحدي', plannedStages: 20,
    art: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M22 80C12 56 30 22 59 18c29-4 51 17 46 43-4 21-22 26-36 21-10-4-17 5-25 13-8 7-17-3-22-15Z" fill="#f8a8c2"/><path d="m39 82 44-44 9 9-44 44-13 4Z" fill="#fff0cf"/><path d="m83 38 8-8 9 9-8 8Z" fill="#d7a45e"/><circle cx="37" cy="38" r="8" fill="#ffd7a4"/></svg>'
  },
  {
    id: 'memory-garden', order: 2, title: 'حديقة الذاكرة', subtitle: 'دوري على كل زوج',
    description: 'اقلبي البطاقات، افتكري أماكن الصور، واجمعي كل زوج متطابق في الحديقة.',
    theme: 'theme-lilac', stageLabel: '18 مرحلة أساسية + مراحل إضافية', plannedStages: 18,
    art: '<svg viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate(-10 42 58)"><rect x="17" y="22" width="48" height="70" rx="10" fill="#d9c8f1"/><path d="M41 40c-13-15-25 4 0 20 25-16 13-35 0-20Z" fill="#fff0cf"/></g><g transform="rotate(10 78 58)"><rect x="55" y="26" width="48" height="70" rx="10" fill="#f4c4d5"/><path d="M79 44c-13-15-25 4 0 20 25-16 13-35 0-20Z" fill="#fff"/></g></svg>'
  }
];
