export type Department = {
  id: string;
  name: string;
  shortName: string;
};

export type IncomingLetter = {
  id: string;
  subject: string;
  sender: string;
  content: string;
  receivedAt: string;
  currentDepartmentId: string;
  previousDepartmentId?: string;
};

export type LetterAnalysis = {
  recommendedDepartmentId: string;
  category: string;
  confidence: number;
  matchedTerms: string[];
  rationale: string;
  status: 'correct' | 'wrong' | 'review';
};

export const departments: Department[] = [
  { id: 'rector', name: 'BDU Rektorluğu', shortName: 'Rektorluq' },
  { id: 'dean', name: 'Fakültə Dekanlığı', shortName: 'Dekanlıq' },
  { id: 'education', name: 'Tədrisin Təşkili və İdarəolunması Mərkəzi', shortName: 'Tədris Mərkəzi' },
  { id: 'international', name: 'Beynəlxalq Əlaqələr Şöbəsi', shortName: 'Beynəlxalq Əlaqələr' },
  { id: 'foreign-students', name: 'Xarici Tələbələrlə İş Şöbəsi', shortName: 'Xarici Tələbələr' },
  { id: 'student-services', name: 'Tələbə Xidmətləri Mərkəzi', shortName: 'Tələbə Xidmətləri' },
  { id: 'finance', name: 'Maliyyə və Büdcə İdarəsi', shortName: 'Maliyyə İdarəsi' },
  { id: 'documents', name: 'Sənədlər və Müraciətlərlə İş Şöbəsi', shortName: 'Sənədlər Şöbəsi' },
];

export function departmentById(id: string) {
  return departments.find(department => department.id === id) || departments[departments.length - 1];
}

type RoutingRule = {
  category: string;
  departmentId: string;
  basis: string;
  keywords: [string, number][];
};

const routingRules: RoutingRule[] = [
  {
    category: 'Akademik məzuniyyət',
    departmentId: 'rector',
    basis: 'Akademik məzuniyyət və məzuniyyətdən qayıdış sənədləri rektorun qərarı ilə icra olunur.',
    keywords: [['akademik məzuniyyət', 8], ['məzuniyyətdən qayıd', 8], ['ailə vəziyyəti', 2], ['hərbi xidmət', 2], ['sosial məzuniyyət', 3], ['təhsilə fasilə', 3]],
  },
  {
    category: 'Tələbələr sırasına bərpa',
    departmentId: 'rector',
    basis: 'Öz ixtisası üzrə əvvəlki universitetə bərpa ərizə əsasında rektorun əmri ilə həyata keçirilir.',
    keywords: [['tələbələr sırasına bərpa', 9], ['təhsilini bərpa', 8], ['bərpa olun', 7], ['bərpa ərizəsi', 8], ['xaric olunma əmri', 3]],
  },
  {
    category: 'İmtahan nəticəsinə etiraz',
    departmentId: 'dean',
    basis: 'Fənn və imtahan nəticəsi ilə bağlı etirazlar aidiyyatı fakültə dekanlığı tərəfindən araşdırılır.',
    keywords: [['imtahan nəticəsinə etiraz', 9], ['imtahan', 2], ['etiraz', 5], ['sualın yenidən yoxlan', 6], ['qiymətləndirməyə etiraz', 7], ['fənn üzrə bal', 2]],
  },
  {
    category: 'Akademik transkript və tədris planı',
    departmentId: 'education',
    basis: 'Transkript, kredit, tədris planı və fənn məlumatları tədrisi idarə edən mərkəzin səlahiyyətindədir.',
    keywords: [['transkript', 8], ['akademik arayış', 7], ['tədris planı', 6], ['kreditlərin', 4], ['fənn məlumat', 4], ['akademik nəticə', 5], ['semestr qeydiyyatı', 4]],
  },
  {
    category: 'Köçürülmə və ixtisas dəyişikliyi',
    departmentId: 'education',
    basis: 'Köçürülmə və ixtisas dəyişikliyi sənədlərinin universitet daxilində ilkin icrasını tədris mərkəzi aparır.',
    keywords: [['köçürülm', 7], ['ixtisas dəyiş', 8], ['təhsilalma formasının dəyiş', 7], ['transfer.edu.az', 6], ['başqa universitetə', 3]],
  },
  {
    category: 'Tələbə mübadiləsi və beynəlxalq proqram',
    departmentId: 'international',
    basis: 'Mübadilə, Erasmus+, Mevlana və Orhun proqramları beynəlxalq əlaqələr üzrə icra olunur.',
    keywords: [['mübadilə', 7], ['erasmus', 8], ['mevlana', 8], ['orhun', 8], ['learning agreement', 6], ['xarici partnyor universitet', 5], ['qəbul edən universitet', 3]],
  },
  {
    category: 'Əcnəbi tələbələrin qəbulu və qeydiyyatı',
    departmentId: 'foreign-students',
    basis: 'Əcnəbi tələbələrin qəbulu, pasport və qeydiyyat sənədləri Xarici Tələbələrlə İş Şöbəsinə yönləndirilir.',
    keywords: [['əcnəbi tələbə', 8], ['xarici tələbə', 8], ['xarici vətəndaş', 7], ['beynəlxalq pasport', 4], ['təhsil vizası', 5], ['miqrasiya qeydiyyatı', 5]],
  },
  {
    category: 'Tələbə arayışı və yataqxana',
    departmentId: 'student-services',
    basis: 'Tələbə arayışları və yataqxana ilə bağlı müraciətlər tələbə xidmətləri üzrə icra olunur.',
    keywords: [['tələbə arayışı', 8], ['təhsil aldığına dair arayış', 8], ['yataqxana', 8], ['yataqxana yeri', 9], ['tələbə kartı', 5], ['yaşayış yeri', 2]],
  },
  {
    category: 'Təhsil haqqı və maliyyə',
    departmentId: 'finance',
    basis: 'Təhsil haqqı, ödəniş, borc və maliyyə arayışları Maliyyə və Büdcə İdarəsinə yönləndirilir.',
    keywords: [['təhsil haqqı', 8], ['ödəniş', 4], ['maliyyə borcu', 8], ['ödəniş borcu', 8], ['bank ödənişi', 6], ['maliyyə arayışı', 7], ['təqaüd ödənişi', 6]],
  },
  {
    category: 'Ümumi rəsmi yazışma',
    departmentId: 'documents',
    basis: 'İcrası konkret idarəyə aid olmayan və ya ümumi xarakterli məktublar qeydiyyat və paylanma üçün Sənədlər və Müraciətlərlə İş Şöbəsinə ötürülür.',
    keywords: [['rəsmi məktub', 3], ['qeydiyyata alın', 4], ['kargüzarlıq', 5], ['sənədin qeydiyyatı', 5], ['müraciətin paylanması', 5]],
  },
];

export const initialIncomingLetters: IncomingLetter[] = [
  {
    id: 'INC-2026-0248',
    subject: 'Ailə vəziyyəti ilə əlaqədar akademik məzuniyyət',
    sender: 'Tələbə A. Məmmədova',
    receivedAt: '19.12.2026 · 09:42',
    currentDepartmentId: 'rector',
    content: 'Ailə vəziyyətimlə əlaqədar 2026/2027-ci tədris ilinin yaz semestri üçün akademik məzuniyyət verilməsini xahiş edirəm. Təsdiqedici sənədlər əlavə olunub.',
  },
  {
    id: 'INC-2026-0247',
    subject: 'İmtahan nəticəsinə etiraz',
    sender: 'Tələbə R. Hüseynli',
    receivedAt: '19.12.2026 · 09:18',
    currentDepartmentId: 'international',
    content: '“Təhlükəsiz proqramlaşdırma” fənni üzrə yekun imtahanın nəticəsinə etiraz edirəm. Üçüncü sualın yenidən yoxlanılmasını xahiş edirəm.',
  },
  {
    id: 'INC-2026-0246',
    subject: 'Orhun mübadilə proqramı üzrə sənədlər',
    sender: 'Tələbə N. Əsgərova',
    receivedAt: '18.12.2026 · 16:05',
    currentDepartmentId: 'international',
    content: 'Orhun tələbə mübadiləsi proqramı üçün ərizə, transkript və Learning Agreement sənədləri təqdim olunur. Qəbul edən universitet Türkiyədə yerləşir.',
  },
  {
    id: 'INC-2026-0245',
    subject: 'Təhsil haqqı borcunun yoxlanılması',
    sender: 'Tələbə E. Quliyev',
    receivedAt: '18.12.2026 · 14:37',
    currentDepartmentId: 'dean',
    content: 'Bank vasitəsilə təhsil haqqı ödənişi edilmişdir. Ödəniş borcunun sistemdə sıfırlanması və maliyyə arayışının verilməsi xahiş olunur.',
  },
  {
    id: 'INC-2026-0244',
    subject: 'Akademik transkriptin tərtib edilməsi',
    sender: 'Tələbə S. Cəfərli',
    receivedAt: '18.12.2026 · 11:20',
    currentDepartmentId: 'education',
    content: 'Magistratura sənədləri üçün keçdiyim fənnlər, kreditlər və akademik nəticələr göstərilməklə ingilisdilli transkriptin tərtibini xahiş edirəm.',
  },
  {
    id: 'INC-2026-0243',
    subject: 'Yataqxana yeri ilə bağlı müraciət',
    sender: 'Tələbə L. Vəliyeva',
    receivedAt: '17.12.2026 · 15:52',
    currentDepartmentId: 'student-services',
    content: 'Regiondan təhsil alan tələbə kimi növbəti semestr üçün yataqxana yeri ilə təmin olunmağımı və yaşayış şəraiti barədə məlumat verilməsini xahiş edirəm.',
  },
];

const normalize = (value: string) => value
  .toLocaleLowerCase('az-AZ')
  .replace(/[“”«»„]/g, '"')
  .replace(/\s+/g, ' ')
  .trim();

export function analyzeLetter(letter: Pick<IncomingLetter, 'subject' | 'content' | 'currentDepartmentId'>): LetterAnalysis {
  const subject = normalize(letter.subject);
  const fullText = normalize(`${letter.subject} ${letter.content}`);
  const scored = routingRules.map(rule => {
    const matchedTerms: string[] = [];
    let score = 0;
    rule.keywords.forEach(([keyword, weight]) => {
      if (fullText.includes(keyword)) {
        score += subject.includes(keyword) ? weight * 1.5 : weight;
        matchedTerms.push(keyword);
      }
    });
    return { rule, score, matchedTerms };
  }).sort((first, second) => second.score - first.score);

  const best = scored[0];
  const second = scored[1];
  if (!best || best.score === 0) {
    return {
      recommendedDepartmentId: 'documents',
      category: 'Qeyri-müəyyən müraciət',
      confidence: 42,
      matchedTerms: [],
      rationale: 'Mövzu və mətndə konkret icraçı idarəni müəyyən etmək üçün kifayət qədər açar ifadə tapılmadı. Məktub qeydiyyat və əl ilə baxış üçün Sənədlər və Müraciətlərlə İş Şöbəsində qalmalıdır.',
      status: 'review',
    };
  }

  const lead = best.score - (second?.score || 0);
  const evidenceStrength = 12 * (1 - Math.exp(-best.score / 12));
  const categoryAdvantage = 8 * (lead / best.score);
  const confidence = Math.min(98, Math.round(72 + evidenceStrength + categoryAdvantage + Math.min(4, best.matchedTerms.length)));
  const matchedTerms = best.matchedTerms.slice(0, 5);
  const status = confidence < 60
    ? 'review'
    : letter.currentDepartmentId === best.rule.departmentId
      ? 'correct'
      : 'wrong';
  return {
    recommendedDepartmentId: best.rule.departmentId,
    category: best.rule.category,
    confidence,
    matchedTerms,
    rationale: `${best.rule.basis} Məktubda ${matchedTerms.map(term => `“${term}”`).join(', ')} ifadələri aşkarlandı.`,
    status,
  };
}
