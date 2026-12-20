export type ApplicationTemplateId =
  | 'general'
  | 'academic-leave'
  | 'academic-return'
  | 'reinstatement'
  | 'transfer'
  | 'exchange'
  | 'exam-appeal'
  | 'foreign-admission';

export type ApplicationValues = Record<string, string>;

export type ApplicationField = {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'date' | 'select';
  placeholder?: string;
  options?: string[];
  required?: boolean;
  full?: boolean;
};

export type ApplicationTemplate = {
  id: ApplicationTemplateId;
  title: string;
  description: string;
  destination: string;
  destinationDetail: string;
  subject: string;
  sourceLabel: string;
  sourceUrl: string;
  fields: ApplicationField[];
  recipient: (values: ApplicationValues) => string;
  applicant: (values: ApplicationValues) => string;
  body: (values: ApplicationValues) => string;
};

const blank = '________________________';

function value(values: ApplicationValues, key: string) {
  const current = values[key]?.trim();
  if (!current) return blank;
  if (/^\d{4}-\d{2}-\d{2}$/.test(current)) {
    const [year, month, day] = current.split('-');
    return `${day}.${month}.${year}`;
  }
  return current;
}

const fullName: ApplicationField = {
  key: 'fullName',
  label: 'Soyad, ad və ata adı',
  placeholder: 'Məsələn, Əliyev Tahir Mahir oğlu',
  required: true,
};

const faculty: ApplicationField = {
  key: 'faculty',
  label: 'Fakültə',
  placeholder: 'Fakültənin tam adı',
  required: true,
};

const specialty: ApplicationField = {
  key: 'specialty',
  label: 'İxtisas',
  placeholder: 'İxtisasın tam adı',
  required: true,
};

const course: ApplicationField = {
  key: 'course',
  label: 'Kurs',
  type: 'select',
  options: ['1-ci kurs', '2-ci kurs', '3-cü kurs', '4-cü kurs', '5-ci kurs'],
  required: true,
};

const applicationDate: ApplicationField = {
  key: 'applicationDate',
  label: 'Ərizə tarixi',
  type: 'date',
  required: true,
};

const attachments: ApplicationField = {
  key: 'attachments',
  label: 'Əlavə olunan sənədlər',
  placeholder: 'Sənədlərin adı və sayı (varsa)',
  full: true,
};

const studentFields = [fullName, faculty, specialty, course];

const rector = () => 'Bakı Dövlət Universitetinin rektoruna';

const dean = (values: ApplicationValues) => `Bakı Dövlət Universitetinin
${value(values, 'faculty')} fakültəsinin dekanına`;

const studentApplicant = (values: ApplicationValues) => `${value(values, 'specialty')} ixtisasının
${value(values, 'course')} tələbəsi
${value(values, 'fullName')} tərəfindən`;

const educationSource = 'https://tm.bsu.edu.az/az/article/18';

export const applicationTemplates: ApplicationTemplate[] = [
  {
    id: 'general',
    title: 'Ümumi dekanlıq ərizəsi',
    description: 'Fakültə dekanlığına ünvanlanan sərbəst mövzulu rəsmi müraciət',
    destination: 'Fakültə Dekanlığı',
    destinationDetail: 'Ərizə tələbənin qeyd etdiyi fakültənin dekanlığına ünvanlanır.',
    subject: 'Rəsmi müraciət',
    sourceLabel: 'BDU — Sənədlər və müraciətlərlə iş şöbəsi',
    sourceUrl: 'http://bsu.edu.az/az/content/mumi_b',
    fields: [
      ...studentFields,
      { key: 'subject', label: 'Ərizənin mövzusu', placeholder: 'Müraciətin mövzusunu qısa yazın', required: true, full: true },
      { key: 'requestText', label: 'Ərizənin mətni', type: 'textarea', placeholder: 'Müraciətinizin səbəbini və konkret xahişinizi yazın...', required: true, full: true },
      { key: 'phone', label: 'Əlaqə nömrəsi', placeholder: '+994 __ ___ __ __' },
      applicationDate,
    ],
    recipient: dean,
    applicant: studentApplicant,
    body: values => `${value(values, 'requestText')}\n\nƏlaqə nömrəsi: ${value(values, 'phone')}`,
  },
  {
    id: 'academic-leave',
    title: 'Akademik məzuniyyət üçün ərizə',
    description: 'Ailə vəziyyəti, sağlamlıq, hərbi xidmət, sosial məzuniyyət və ya xaricdə təhsil üçün',
    destination: 'BDU Rektorluğu',
    destinationDetail: 'Ərizə rektorun adına yazılır və müvafiq fakültə dekanlığı vasitəsilə təqdim olunur.',
    subject: 'Akademik məzuniyyət verilməsi haqqında',
    sourceLabel: 'BDU — Qaydalar, bölmə 5.1',
    sourceUrl: educationSource,
    fields: [
      ...studentFields,
      {
        key: 'leaveReason',
        label: 'Akademik məzuniyyətin əsası',
        type: 'select',
        options: ['Ailə vəziyyəti', 'Sağlamlıq', 'Müddətli həqiqi hərbi xidmət', 'Sosial məzuniyyət', 'Xarici ölkədə təhsil proqramı'],
        required: true,
        full: true,
      },
      { key: 'startDate', label: 'Başlanma tarixi', type: 'date', required: true },
      { key: 'endDate', label: 'Bitmə tarixi', type: 'date', required: true },
      { key: 'reasonText', label: 'Səbəb və əlavə məlumat', type: 'textarea', placeholder: 'Akademik məzuniyyət tələb etməyinizin səbəbini ətraflı yazın...', required: true, full: true },
      attachments,
      applicationDate,
    ],
    recipient: rector,
    applicant: studentApplicant,
    body: values => `Sizi xahiş edirəm ki, “${value(values, 'leaveReason')}” əsasında ${value(values, 'startDate')} tarixindən ${value(values, 'endDate')} tarixinədək mənə akademik məzuniyyət verilməsi barədə əmr verəsiniz.\n\nSəbəb və əlavə məlumat: ${value(values, 'reasonText')}\n\nƏlavə olunan sənədlər: ${value(values, 'attachments')}`,
  },
  {
    id: 'academic-return',
    title: 'Akademik məzuniyyətdən qayıdış ərizəsi',
    description: 'Akademik məzuniyyət bitdikdən sonra növbəti semestrdən tədrisə qayıtmaq üçün',
    destination: 'BDU Rektorluğu',
    destinationDetail: 'Qayıdış ərizəsi rektorun adına tərtib olunur və fakültə dekanlığına təqdim edilir.',
    subject: 'Akademik məzuniyyətdən qayıdaraq tədrisə başlamaq haqqında',
    sourceLabel: 'BDU — Qaydalar, bölmə 5.2',
    sourceUrl: educationSource,
    fields: [
      ...studentFields,
      { key: 'academicYear', label: 'Qayıdış tədris ili', placeholder: 'Məsələn, 2026/2027', required: true },
      { key: 'semester', label: 'Semestr', type: 'select', options: ['Payız semestri', 'Yaz semestri'], required: true },
      { key: 'leaveOrder', label: 'Akademik məzuniyyət əmri', placeholder: 'Əmrin nömrəsi və tarixi (məlumdursa)', full: true },
      attachments,
      applicationDate,
    ],
    recipient: rector,
    applicant: studentApplicant,
    body: values => `Akademik məzuniyyət müddətim başa çatdığı üçün ${value(values, 'academicYear')}-ci tədris ilinin ${value(values, 'semester')}indən tədris prosesinə buraxılmağımı Sizdən xahiş edirəm.\n\nAkademik məzuniyyət haqqında əmr: ${value(values, 'leaveOrder')}\nƏlavə olunan sənədlər: ${value(values, 'attachments')}`,
  },
  {
    id: 'reinstatement',
    title: 'Tələbələr sırasına bərpa ərizəsi',
    description: 'Əvvəl təhsil aldığı universitetdə və ixtisasda təhsilini bərpa etmək üçün',
    destination: 'BDU Rektorluğu',
    destinationDetail: 'Öz ixtisası üzrə əvvəlki ali təhsil müəssisəsinə bərpa şəxsin ərizəsi əsasında rektorun əmri ilə həyata keçirilir.',
    subject: 'Tələbələr sırasına bərpa olunmaq haqqında',
    sourceLabel: 'BDU — Qaydalar, bölmə 4.2 və 4.4',
    sourceUrl: educationSource,
    fields: [
      fullName,
      { key: 'previousUniversity', label: 'Əvvəlki ali təhsil müəssisəsi', placeholder: 'Universitetin tam adı', required: true, full: true },
      faculty,
      specialty,
      { key: 'previousCourse', label: 'Xaric olunan zaman kurs', type: 'select', options: course.options, required: true },
      { key: 'returnCourse', label: 'Bərpa olunmaq istənilən kurs', type: 'select', options: course.options, required: true },
      { key: 'dismissalDate', label: 'Xaric olunma tarixi', type: 'date', required: true },
      { key: 'dismissalOrder', label: 'Xaric olunma əmri', placeholder: 'Əmrin nömrəsi (məlumdursa)' },
      { key: 'reasonText', label: 'Bərpa üçün əsas və əlavə məlumat', type: 'textarea', placeholder: 'Xaric olunma və təhsilə bərpa səbəblərini yazın...', required: true, full: true },
      attachments,
      applicationDate,
    ],
    recipient: rector,
    applicant: values => `${value(values, 'previousUniversity')} ali təhsil müəssisəsinin
${value(values, 'specialty')} ixtisası üzrə keçmiş tələbəsi
${value(values, 'fullName')} tərəfindən`,
    body: values => `${value(values, 'dismissalDate')} tarixində tələbələr sırasından xaric olunmuşam. Təhsilimi davam etdirmək üçün ${value(values, 'faculty')} fakültəsinin “${value(values, 'specialty')}” ixtisası üzrə ${value(values, 'returnCourse')} təhsil almaq şərti ilə tələbələr sırasına bərpa olunmağımı Sizdən xahiş edirəm.\n\nXaric olunma əmri: ${value(values, 'dismissalOrder')}\nBərpa üçün əsas: ${value(values, 'reasonText')}\n\nƏlavə olunan sənədlər: ${value(values, 'attachments')}`,
  },
  {
    id: 'transfer',
    title: 'Köçürülmə / ixtisas dəyişikliyi ərizəsi',
    description: 'Başqa universitetə, ixtisasa və ya təhsilalma formasına köçürülmək üçün',
    destination: 'Tədrisin Təşkili və İdarəolunması Mərkəzi',
    destinationDetail: 'Ərizə əvvəlcə BDU-da yoxlanılır və viza qoyulur; təsdiqlənmiş sənədlər sonra transfer.edu.az-da tələbənin şəxsi kabineti vasitəsilə təqdim olunur.',
    subject: 'Köçürülmə / ixtisas və ya təhsilalma formasının dəyişdirilməsi haqqında',
    sourceLabel: 'BDU — Qaydalar, bölmə 2.9',
    sourceUrl: educationSource,
    fields: [
      fullName,
      { key: 'currentUniversity', label: 'Hazırda təhsil aldığı universitet', placeholder: 'Universitetin tam adı', required: true, full: true },
      { key: 'currentSpecialty', label: 'Hazırkı ixtisas', placeholder: 'Hazırkı ixtisasın adı', required: true },
      course,
      { key: 'targetUniversity', label: 'Köçürülmək istədiyi universitet', placeholder: 'Universitetin tam adı', required: true },
      { key: 'targetSpecialty', label: 'Seçdiyi yeni ixtisas', placeholder: 'Yeni ixtisasın adı', required: true },
      { key: 'currentForm', label: 'Hazırkı təhsilalma forması', type: 'select', options: ['Əyani', 'Qiyabi'], required: true },
      { key: 'targetForm', label: 'İstənilən təhsilalma forması', type: 'select', options: ['Əyani', 'Qiyabi'], required: true },
      { key: 'admissionScore', label: 'Qəbul imtahanı balı', placeholder: 'DİM üzrə topladığı bal', required: true },
      { key: 'reasonText', label: 'Köçürülmə səbəbi', type: 'textarea', placeholder: 'Köçürülmə və ya dəyişiklik səbəbini ətraflı yazın...', required: true, full: true },
      attachments,
      applicationDate,
    ],
    recipient: () => 'Azərbaycan Respublikasının Elm və Təhsil Nazirliyinə',
    applicant: values => `${value(values, 'currentUniversity')} ali təhsil müəssisəsinin
${value(values, 'currentSpecialty')} ixtisasının ${value(values, 'course')} tələbəsi
${value(values, 'fullName')} tərəfindən`,
    body: values => `Hazırda “${value(values, 'currentSpecialty')}” ixtisası üzrə ${value(values, 'currentForm')} təhsil alıram. “${value(values, 'targetSpecialty')}” ixtisası üzrə ${value(values, 'targetUniversity')} ali təhsil müəssisəsinə, ${value(values, 'targetForm')} təhsilalma formasına köçürülməyimə razılıq verilməsini xahiş edirəm.\n\nQəbul imtahanı balım: ${value(values, 'admissionScore')}\nKöçürülmə səbəbi: ${value(values, 'reasonText')}\n\nƏlavə olunan sənədlər: ${value(values, 'attachments')}`,
  },
  {
    id: 'exchange',
    title: 'Tələbə mübadiləsi üçün ərizə',
    description: 'Erasmus+, Mevlana, Orhun və digər akademik mübadilə proqramlarına müraciət üçün',
    destination: 'Beynəlxalq Əlaqələr Şöbəsi',
    destinationDetail: 'Doldurulmuş ərizə və tələb olunan əlavə sənədlər BDU-nun Beynəlxalq Əlaqələr Şöbəsinə təqdim olunur.',
    subject: 'Tələbə mübadiləsi proqramında iştirak haqqında',
    sourceLabel: 'BDU — Tələbə mübadiləsi elanı',
    sourceUrl: 'http://bsu.edu.az/az/news/bdu_tlblrinin_nzrin28102024030420',
    fields: [
      ...studentFields,
      { key: 'program', label: 'Mübadilə proqramı', type: 'select', options: ['Erasmus+', 'Mevlana', 'Orhun', 'Digər'], required: true },
      { key: 'hostUniversity', label: 'Qəbul edən universitet', placeholder: 'Universitetin və ölkənin adı', required: true },
      { key: 'exchangePeriod', label: 'Mübadilə dövrü', placeholder: 'Məsələn, 2026/2027 yaz semestri', required: true, full: true },
      { key: 'language', label: 'Tədris dili və səviyyəsi', placeholder: 'Məsələn, İngilis dili — B2', required: true },
      { key: 'phone', label: 'Əlaqə nömrəsi', placeholder: '+994 __ ___ __ __', required: true },
      { key: 'email', label: 'E-poçt ünvanı', placeholder: 'ad@example.com', required: true },
      { key: 'motivation', label: 'İştirak məqsədi', type: 'textarea', placeholder: 'Proqrama qoşulma məqsədinizi qısa şəkildə yazın...', required: true, full: true },
      attachments,
      applicationDate,
    ],
    recipient: () => 'Bakı Dövlət Universitetinin\nBeynəlxalq Əlaqələr Şöbəsinin rəhbərinə',
    applicant: studentApplicant,
    body: values => `${value(values, 'program')} proqramı çərçivəsində ${value(values, 'exchangePeriod')} ərzində ${value(values, 'hostUniversity')} universitetində təhsil almaq üçün müsabiqədə iştirak etməyimə icazə verilməsini xahiş edirəm.\n\nTədris dili və səviyyəsi: ${value(values, 'language')}\nİştirak məqsədi: ${value(values, 'motivation')}\n\nƏlaqə: ${value(values, 'phone')} · ${value(values, 'email')}\nƏlavə olunan sənədlər: ${value(values, 'attachments')}`,
  },
  {
    id: 'exam-appeal',
    title: 'İmtahan nəticəsinə etiraz ərizəsi',
    description: 'İmtahanın qiymətləndirilməsi və ya konkret sualın nəticəsi ilə bağlı etiraz üçün',
    destination: 'Fakültə Dekanlığı',
    destinationDetail: 'Etiraz müvafiq fənn və imtahan məlumatları göstərilməklə fakültə dekanlığına təqdim olunur.',
    subject: 'İmtahan nəticəsinə etiraz haqqında',
    sourceLabel: 'BDU LMS — İmtahan etirazı forması',
    sourceUrl: 'https://lms.bsu.edu.az/',
    fields: [
      ...studentFields,
      { key: 'courseName', label: 'Fənnin adı', placeholder: 'İmtahan verdiyiniz fənnin tam adı', required: true, full: true },
      { key: 'examDate', label: 'İmtahan tarixi', type: 'date', required: true },
      { key: 'examType', label: 'İmtahanın növü', type: 'select', options: ['Yekun imtahan', 'Təkrar imtahan', 'Semestr daxili qiymətləndirmə'], required: true },
      { key: 'questionNumber', label: 'Etiraz olunan sual', placeholder: 'Sualın nömrəsi (konkret sual üçündür)' },
      { key: 'appealText', label: 'Etirazın əsaslandırılması', type: 'textarea', placeholder: 'Etirazınızı faktlarla və aydın şəkildə əsaslandırın...', required: true, full: true },
      attachments,
      applicationDate,
    ],
    recipient: dean,
    applicant: studentApplicant,
    body: values => `${value(values, 'examDate')} tarixində “${value(values, 'courseName')}” fənni üzrə keçirilən ${value(values, 'examType')} nəticəsinin yenidən yoxlanılmasını Sizdən xahiş edirəm.\n\nEtiraz olunan sual: ${value(values, 'questionNumber')}\nEtirazın əsaslandırılması: ${value(values, 'appealText')}\n\nƏlavə olunan sənədlər: ${value(values, 'attachments')}`,
  },
  {
    id: 'foreign-admission',
    title: 'Əcnəbi tələbənin qəbulu üçün ərizə',
    description: 'Seçilən ixtisas, tədris dili və təhsilalma forması göstərilməklə universitetə qəbul üçün',
    destination: 'Xarici Tələbələrlə İş Şöbəsi',
    destinationDetail: 'Ərizə universitetin rəhbərinə ünvanlanır və Xarici Tələbələrlə İş Şöbəsindəki sənəd qəbulu prosesinə əlavə olunur.',
    subject: 'Bakı Dövlət Universitetinə qəbul olunmaq haqqında',
    sourceLabel: 'BDU — Əcnəbi vətəndaşların qəbulu',
    sourceUrl: 'http://bsu.edu.az/az/content/20222023c_tdrs_l_n_cnb_vtndalarin_qbulu',
    fields: [
      fullName,
      { key: 'birthDate', label: 'Doğum tarixi', type: 'date', required: true },
      { key: 'citizenship', label: 'Vətəndaşlıq', placeholder: 'Ölkənin adı', required: true },
      { key: 'passport', label: 'Beynəlxalq pasport nömrəsi', placeholder: 'Pasportun seriyası və nömrəsi', required: true },
      { key: 'targetSpecialty', label: 'Seçilən ixtisas', placeholder: 'İxtisasın tam adı', required: true, full: true },
      { key: 'educationLevel', label: 'Təhsil səviyyəsi', type: 'select', options: ['Bakalavriat', 'Magistratura', 'Doktorantura'], required: true },
      { key: 'instructionLanguage', label: 'Tədris dili', type: 'select', options: ['Azərbaycan dili', 'İngilis dili', 'Rus dili'], required: true },
      { key: 'educationForm', label: 'Təhsilalma forması', type: 'select', options: ['Əyani', 'Qiyabi'], required: true },
      { key: 'email', label: 'E-poçt ünvanı', placeholder: 'ad@example.com', required: true },
      { key: 'phone', label: 'Əlaqə nömrəsi', placeholder: 'Ölkə kodu ilə yazın', required: true },
      applicationDate,
    ],
    recipient: rector,
    applicant: values => `${value(values, 'citizenship')} vətəndaşı
${value(values, 'fullName')} tərəfindən`,
    body: values => `Bakı Dövlət Universitetinin ${value(values, 'educationLevel')} səviyyəsində “${value(values, 'targetSpecialty')}” ixtisasına qəbul olunmağımı Sizdən xahiş edirəm.\n\nSeçilən tədris dili: ${value(values, 'instructionLanguage')}\nTəhsilalma forması: ${value(values, 'educationForm')}\nDoğum tarixi: ${value(values, 'birthDate')}\nBeynəlxalq pasport: ${value(values, 'passport')}\n\nƏlaqə: ${value(values, 'phone')} · ${value(values, 'email')}`,
  },
];

export function getApplicationTemplate(id?: string) {
  return applicationTemplates.find(template => template.id === id);
}

export function createApplicationDocument(id: ApplicationTemplateId, values: ApplicationValues) {
  const template = getApplicationTemplate(id) || applicationTemplates[0];
  return `BAKI DÖVLƏT UNİVERSİTETİ\n\n${template.recipient(values)}\n\n${template.applicant(values)}\n\nƏRİZƏ\nMövzu: ${template.subject}\n\n${template.body(values)}\n\nTarix: ${value(values, 'applicationDate')}\nİmza: ${value(values, 'fullName')}`;
}
