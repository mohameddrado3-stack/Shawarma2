import type { ArtTool } from '../types';

export type ArtChallengeDifficulty = 'بداية' | 'متوسط' | 'متقدم';

export interface ArtChallenge {
  id: number;
  title: string;
  category: string;
  difficulty: ArtChallengeDifficulty;
  brief: string;
  checklist: string[];
  tools: ArtTool[];
  palette: string[];
}

export const ART_STUDIO_CHALLENGES: readonly ArtChallenge[] = [
  { id: 1, title: 'شروق هادي', category: 'ألوان وأشكال', difficulty: 'بداية', brief: 'اعملي لوحة شروق فيها شمس كبيرة وأفق بسيط وتدرّج من لون دافي للون أفتح.', checklist: ['الشمس واضحة ومكانها متوازن.','فيه لونين أو أكتر في السماء.','الأفق منفصل عن السماء.'], tools: ['ellipse','soft-brush','fill'], palette: ['#f5c77f','#ef9db8','#b9d8f0','#11152c'] },
  { id: 2, title: 'زهرة من خيالك', category: 'طبيعة', difficulty: 'بداية', brief: 'ارسمي زهرة من تصميمك، وخلي البتلات والساق والورق واضحين.', checklist: ['الزهرة فيها 5 بتلات أو أكتر.','الساق والأوراق ظاهرين.','استخدمي لونين مختلفين على الأقل.'], tools: ['ellipse','pencil','soft-brush'], palette: ['#ef9db8','#f5c77f','#82d5cf','#11152c'] },
  { id: 3, title: 'فنجان على المكتب', category: 'أشياء يومية', difficulty: 'بداية', brief: 'اعملي رسمة لفنجان ومفرش صغير، وضيفي تفصيلة واحدة حوالين الفنجان.', checklist: ['شكل الفنجان ومقبضه واضحين.','فيه سطح أو مفرش تحت الفنجان.','فيه تفصيلة إضافية من اختيارك.'], tools: ['rectangle','ellipse','line','pencil'], palette: ['#f5c77f','#b9a3e8','#b9d8f0','#11152c'] },
  { id: 4, title: 'سحابة ومطر', category: 'طبيعة', difficulty: 'بداية', brief: 'ارسمي سحابة ومطر خفيف، وخلي اتجاه الخطوط منظم ومريح للعين.', checklist: ['السحابة مكوّنة من أشكال متصلة.','قطرات المطر واضحة.','الخلفية فيها لون هادي.'], tools: ['ellipse','line','soft-brush'], palette: ['#b9d8f0','#82d5cf','#b9a3e8','#11152c'] },
  { id: 5, title: 'فراشة متناظرة', category: 'أشكال', difficulty: 'بداية', brief: 'صممي فراشة جناحاها شبه بعض، مع جسم وقرون استشعار.', checklist: ['الجناحان متوازنان.','الجسم في المنتصف.','فيه نقوش بسيطة على الأجنحة.'], tools: ['ellipse','line','pencil'], palette: ['#ef9db8','#f5c77f','#82d5cf','#b9a3e8'] },
  { id: 6, title: 'لوحة بأربع ألوان', category: 'ألوان', difficulty: 'متوسط', brief: 'اعملي تكوين كامل باستخدام أربعة ألوان فقط من لوحة الألوان المعتمدة.', checklist: ['استخدمتي أربعة ألوان فقط.','فيه عنصر رئيسي واضح.','الألوان موزعة من غير زحمة.'], tools: ['pencil','thick-brush','fill','ellipse'], palette: ['#11152c','#f5c77f','#ef9db8','#82d5cf'] },
  { id: 7, title: 'شجرة بطبقات', category: 'طبقات', difficulty: 'متوسط', brief: 'اعملي شجرة على ثلاث طبقات: خلفية، جسم الشجرة، وتفاصيل الأوراق.', checklist: ['فيه ثلاث طبقات مستخدمة.','الجذع منفصل عن الأوراق.','الخلفية لا تغطي عناصر الشجرة.'], tools: ['ellipse','thick-brush','pencil'], palette: ['#82d5cf','#9acb9d','#f5c77f','#11152c'] },
  { id: 8, title: 'شباك بالليل', category: 'تكوين', difficulty: 'متوسط', brief: 'ارسمي شباك يطل على سماء ليلية، مع قمر ونجمتين على الأقل.', checklist: ['إطار الشباك واضح.','القمر والنجوم في الخلفية.','فيه فرق واضح بين الداخل والخارج.'], tools: ['rectangle','line','ellipse','fill'], palette: ['#11152c','#b9a3e8','#f5c77f','#b9d8f0'] },
  { id: 9, title: 'كوكب ومداره', category: 'أشكال', difficulty: 'متوسط', brief: 'صممي كوكبًا بسطح ملوّن ومدار يلف حواليه، مع نجوم صغيرة.', checklist: ['الكوكب هو العنصر الرئيسي.','المدار ظاهر حول الكوكب.','الخلفية فيها نقاط نجوم.'], tools: ['ellipse','line','soft-brush'], palette: ['#b9a3e8','#82d5cf','#f5c77f','#11152c'] },
  { id: 10, title: 'عصفور على غصن', category: 'طبيعة', difficulty: 'متوسط', brief: 'ارسمي عصفورًا واقفًا على غصن، وركّزي على اتجاه الجسم والمنقار والذيل.', checklist: ['الجسم والرأس واضحان.','المنقار والذيل ظاهرين.','الغصن متصل بمكان وقوف العصفور.'], tools: ['ellipse','pencil','line','soft-brush'], palette: ['#f5c77f','#b9d8f0','#82d5cf','#11152c'] },
  { id: 11, title: 'بيت صغير', category: 'منظور', difficulty: 'متوسط', brief: 'اعملي بيت بسيط بواجهة وسقف وباب وشباك، واستخدمي الخطوط المستقيمة.', checklist: ['السقف والواجهة منفصلان.','الباب والشباك واضحان.','فيه أرض أو خلفية للمشهد.'], tools: ['line','rectangle','fill'], palette: ['#ef9db8','#f5c77f','#82d5cf','#11152c'] },
  { id: 12, title: 'بحر وقت الغروب', category: 'طبيعة', difficulty: 'متوسط', brief: 'ارسمي بحرًا وقت الغروب، وبيّني انعكاس الشمس على سطح المياه.', checklist: ['خط الأفق واضح.','انعكاس الشمس ظاهر على الماء.','فيه ثلاث درجات لونية على الأقل.'], tools: ['soft-brush','line','ellipse'], palette: ['#ef9db8','#f5c77f','#b9a3e8','#11152c'] },
  { id: 13, title: 'باقة زهور', category: 'تكوين', difficulty: 'متوسط', brief: 'رتّبي ثلاث زهور مختلفة في باقة واحدة، مع ورق يربطها ببعض.', checklist: ['ثلاث زهور مميزة.','أحجام الزهور مختلفة.','الأوراق أو الشريط رابط التكوين.'], tools: ['ellipse','pencil','soft-brush'], palette: ['#ef9db8','#f5c77f','#82d5cf','#b9a3e8'] },
  { id: 14, title: 'شارع بعد المطر', category: 'مشهد', difficulty: 'متقدم', brief: 'اعملي شارعًا فيه مبانٍ وانعكاسات مياه، واستخدمي طبقة منفصلة للإضاءة.', checklist: ['المباني والأرض واضحان.','الانعكاسات مختلفة عن سطح الطريق.','الإضاءة على طبقة منفصلة.'], tools: ['rectangle','line','soft-brush','fill'], palette: ['#11152c','#b9d8f0','#ef9db8','#f5c77f'] },
  { id: 15, title: 'ملصق بعنوان', category: 'تصميم', difficulty: 'متقدم', brief: 'صممي ملصقًا بسيطًا بعنوان قصير من اختيارك، مع شكل رئيسي وإطار.', checklist: ['العنوان مقروء.','العنصر الرئيسي يلفت النظر.','الإطار والمساحات متوازنة.'], tools: ['rectangle','line','ellipse','thick-brush'], palette: ['#11152c','#f5c77f','#ef9db8','#82d5cf'] },
  { id: 16, title: 'حديقة بثلاث طبقات', category: 'طبقات', difficulty: 'متقدم', brief: 'ابني حديقة فيها خلفية بعيدة، نباتات في المنتصف، وتفاصيل قريبة في المقدمة.', checklist: ['ثلاث طبقات للمسافات.','العناصر الأمامية أوضح وأكبر.','الألوان تفرّق بين المسافات.'], tools: ['soft-brush','ellipse','pencil','fill'], palette: ['#82d5cf','#9acb9d','#f5c77f','#11152c'] },
  { id: 17, title: 'بوستر نجوم', category: 'تصميم', difficulty: 'متقدم', brief: 'اعملي بوستر ليلي فيه عنوان، كوكب أو قمر، وثلاث مجموعات نجوم.', checklist: ['العنوان ظاهر.','عنصر سماوي رئيسي.','ثلاث مجموعات نجوم موزعة.'], tools: ['ellipse','line','soft-brush','rectangle'], palette: ['#11152c','#b9a3e8','#f5c77f','#b9d8f0'] },
  { id: 18, title: 'منظور غرفة', category: 'منظور', difficulty: 'متقدم', brief: 'ارسمي غرفة بمنظور بسيط: أرضية وحائط وقطعة أثاث، مع نقطة تلاشي تقريبية.', checklist: ['الأرضية والحائط واضحان.','خطوط الأثاث متوافقة مع اتجاه المنظور.','نقطة التلاشي أو اتجاهها مفهوم.'], tools: ['line','rectangle','pencil'], palette: ['#b9d8f0','#f5c77f','#b9a3e8','#11152c'] },
  { id: 19, title: 'لوحة مزاجية', category: 'تكوين', difficulty: 'متقدم', brief: 'عبّري عن إحساس تختاريه بالألوان والأشكال من غير ما ترسمي شيئًا حرفيًا.', checklist: ['اختيار إحساس واحد واضح.','الألوان متناسقة مع الإحساس.','الأشكال موزعة بتوازن.'], tools: ['thick-brush','soft-brush','ellipse','fill'], palette: ['#ef9db8','#b9a3e8','#82d5cf','#11152c'] },
  { id: 20, title: 'الغلاف النهائي', category: 'مشروع ختامي', difficulty: 'متقدم', brief: 'اعملي لوحة نهائية تجمع فكرة وعنوانًا وتكوينًا واضحًا، واستخدمي الطبقات والحفظ والتصدير.', checklist: ['فكرة وعنوان واضحان.','ثلاث طبقات مستخدمة على الأقل.','احفظي المشروع وصدّري نسخة PNG.'], tools: ['pencil','soft-brush','rectangle','ellipse','line'], palette: ['#11152c','#f5c77f','#ef9db8','#82d5cf'] }
];

export function validateArtStudioChallenges(challenges: readonly ArtChallenge[] = ART_STUDIO_CHALLENGES): string[] {
  const errors: string[] = [];
  const ids = new Set<number>();
  const titles = new Set<string>();
  const categories = new Set<string>();
  const allowedTools: ArtTool[] = ['pencil','soft-brush','thick-brush','eraser','fill','eyedropper','line','rectangle','ellipse'];

  for (const challenge of challenges) {
    if (!Number.isSafeInteger(challenge.id) || challenge.id < 1 || challenge.id > 20 || ids.has(challenge.id)) {
      errors.push('رقم تحدي مكرر أو غير صالح.');
    }
    ids.add(challenge.id);
    if (typeof challenge.title !== 'string' || !challenge.title.trim() || titles.has(challenge.title)) {
      errors.push('عنوان تحدي فارغ أو مكرر.');
    }
    titles.add(challenge.title);
    if (typeof challenge.category !== 'string' || !challenge.category.trim()) errors.push(`التحدي ${challenge.id} من غير تصنيف واضح.`);
    else categories.add(challenge.category);
    if (typeof challenge.brief !== 'string' || !challenge.brief.trim()) errors.push(`التحدي ${challenge.id} ناقص وصف المهمة.`);

    const expectedDifficulty: ArtChallengeDifficulty = challenge.id <= 5 ? 'بداية' : challenge.id <= 13 ? 'متوسط' : 'متقدم';
    if (challenge.difficulty !== expectedDifficulty) errors.push(`تدرج صعوبة التحدي ${challenge.id} مش متوافق مع ترتيب الرحلة.`);

    const criteria = Array.isArray(challenge.checklist) ? challenge.checklist : [];
    if (criteria.length < 3 || criteria.length > 5 ||
        criteria.some(item => typeof item !== 'string' || !item.trim()) ||
        new Set(criteria).size !== criteria.length) {
      errors.push(`التحدي ${challenge.id} ناقص معايير مراجعة واضحة أو فيه تكرار.`);
    }

    if (challenge.tools.length === 0 || new Set(challenge.tools).size !== challenge.tools.length ||
        challenge.tools.some(tool => !allowedTools.includes(tool))) {
      errors.push(`التحدي ${challenge.id} فيه أداة غير معروفة أو مكررة.`);
    }

    if (challenge.palette.length < 3 || challenge.palette.length > 6 ||
        new Set(challenge.palette.map(color => color.toLowerCase())).size !== challenge.palette.length ||
        challenge.palette.some(color => !/^#[0-9a-f]{6}$/i.test(color))) {
      errors.push(`لوحة ألوان التحدي ${challenge.id} غير صالحة أو فيها لون مكرر.`);
    }
  }

  if (challenges.length !== 20 || ids.size !== 20 ||
      [...ids].some(id => id < 1 || id > 20)) {
    errors.push('حزمة تحديات الرسم لازم تحتوي على 20 تحدي مستقل بأرقام متصلة.');
  }
  if (categories.size < 6) errors.push('تحديات الرسم محتاجة تنوع أكبر في التصنيفات.');
  return errors;
}

export function getArtStudioChallenge(id: number): ArtChallenge | null {
  return ART_STUDIO_CHALLENGES.find(challenge => challenge.id === id) ?? null;
}

/** Returns true only when every checklist index is explicitly confirmed. */
export function hasCompleteChallengeChecklist(
  checklistLength: number,
  checkedIndexes: Iterable<number>
): boolean {
  if (!Number.isSafeInteger(checklistLength) || checklistLength <= 0) return false;
  const checked = new Set<number>();
  for (const index of checkedIndexes) {
    if (Number.isSafeInteger(index) && index >= 0 && index < checklistLength) checked.add(index);
  }
  return checked.size === checklistLength;
}
