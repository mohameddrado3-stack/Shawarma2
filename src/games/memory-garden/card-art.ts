const ART: Record<string, string> = {
  flower: '<g fill="#ef9db8"><circle cx="60" cy="30" r="13"/><circle cx="84" cy="46" r="13"/><circle cx="76" cy="74" r="13"/><circle cx="44" cy="74" r="13"/><circle cx="36" cy="46" r="13"/></g><circle cx="60" cy="52" r="11" fill="#f5c77f"/><path d="M60 63v32" fill="none" stroke="#82bda0" stroke-width="6" stroke-linecap="round"/><path d="M60 82q-16-12-22 0 14 8 22 0Z" fill="#82bda0"/>',
  butterfly: '<path d="M56 50C20 5 10 37 31 58 7 80 27 100 56 67Zm8 0C100 5 110 37 89 58c24 22 4 42-25 9Z" fill="#b9a3e8"/><path d="M60 38v42m0-42q-8-17-16-13m16 13q8-17 16-13" fill="none" stroke="#f5c77f" stroke-width="5" stroke-linecap="round"/><circle cx="31" cy="58" r="5" fill="#fff0cf"/><circle cx="89" cy="58" r="5" fill="#fff0cf"/>',
  moon: '<path d="M80 18c-30 5-43 42-23 66 10 13 27 18 42 12-11 14-31 20-49 12-28-13-36-50-15-73C47 21 65 15 80 18Z" fill="#f5c77f"/><path d="m88 28 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z" fill="#ef9db8"/>',
  bird: '<path d="M24 70c4-24 28-40 52-32 9 3 17 11 21 21-13-5-24-3-33 6-12 12-24 18-40 5Z" fill="#82d5cf"/><path d="m91 58 17 8-18 5" fill="#f5c77f"/><circle cx="70" cy="49" r="4" fill="#171a36"/><path d="M44 77q-6 12-16 15m33-13q4 12 15 15" fill="none" stroke="#f5c77f" stroke-width="5" stroke-linecap="round"/>',
  star: '<path d="m60 12 13 31 34 3-26 21 8 34-29-19-29 19 8-34L13 46l34-3Z" fill="#f5c77f"/><circle cx="60" cy="56" r="7" fill="#fff0cf"/>',
  mushroom: '<path d="M18 56c3-25 21-40 42-40s39 15 42 40c-25 10-59 10-84 0Z" fill="#ef9db8"/><path d="M43 56h34l-4 39H47Z" fill="#fff0cf"/><circle cx="43" cy="39" r="5" fill="#fff0cf"/><circle cx="69" cy="28" r="6" fill="#fff0cf"/><circle cx="82" cy="45" r="4" fill="#fff0cf"/>',
  cat: '<path d="m29 46-3-27 23 13q11-4 22 0l23-13-3 29c12 20 2 47-31 47S17 68 29 46Z" fill="#f5c77f"/><path d="M43 60v1m34-1v1" stroke="#171a36" stroke-width="7" stroke-linecap="round"/><path d="M54 73q6 7 12 0m-30-3-18-4m18 12-18 4m70-12 18-4m-18 12 18 4" fill="none" stroke="#171a36" stroke-width="3" stroke-linecap="round"/><path d="M60 65 54 69h12Z" fill="#ef9db8"/>',
  leaf: '<path d="M17 90C17 38 48 13 103 17c-2 54-27 85-80 73Z" fill="#82bda0"/><path d="M27 84 88 28M50 62l-3-23m20 4 20-2m-35 51 2-21" fill="none" stroke="#e8f1cf" stroke-width="4" stroke-linecap="round"/>',
  berry: '<path d="M23 55c0-16 14-27 30-22 7-14 31-14 38 0 17-5 30 6 29 22-1 27-25 44-48 44S23 82 23 55Z" fill="#ef9db8"/><path d="M60 32q-3-18 17-22m-17 22q-15-14-29-4m29 4q16-16 31-8" fill="none" stroke="#82bda0" stroke-width="6" stroke-linecap="round"/><g fill="#fff0cf"><circle cx="43" cy="58" r="3"/><circle cx="65" cy="51" r="3"/><circle cx="84" cy="62" r="3"/><circle cx="58" cy="78" r="3"/><circle cx="91" cy="80" r="3"/></g>',
  cloud: '<path d="M29 83c-14 0-22-10-22-22 0-13 10-23 23-23 6-20 32-27 47-12 6 6 9 13 9 21 17-3 29 8 29 23 0 8-7 13-18 13Z" fill="#b9d8f0"/><path d="M42 63h1m35 0h1" stroke="#5b6688" stroke-width="7" stroke-linecap="round"/><path d="M53 73q9 9 18 0" fill="none" stroke="#5b6688" stroke-width="3" stroke-linecap="round"/>',
  shell: '<path d="M60 96C24 96 16 76 22 55c6-23 21-39 38-39s32 16 38 39c6 21-2 41-38 41Z" fill="#f4c8a4"/><path d="M60 17v78M60 19 38 89M60 19l22 70M60 19 25 64m35-45 35 45" fill="none" stroke="#c58e83" stroke-width="4" stroke-linecap="round"/>',
  sun: '<circle cx="60" cy="59" r="27" fill="#f5c77f"/><path d="M60 10v15m0 68v15M11 59h15m68 0h15M25 24l11 11m48 48 11 11M95 24 84 35M36 83 25 94" stroke="#ef9db8" stroke-width="8" stroke-linecap="round"/><path d="M50 57h1m18 0h1m-17 14q7 6 14 0" stroke="#5c4b59" stroke-width="4" stroke-linecap="round"/>'
};

export function memoryCardArt(symbol: string): string {
  const artwork = ART[symbol];
  if (!artwork) return '<circle cx="60" cy="60" r="34" fill="#f5c77f"/>';
  return `<svg viewBox="0 0 120 120" role="img" aria-label="رسم توضيحي">${artwork}</svg>`;
}
