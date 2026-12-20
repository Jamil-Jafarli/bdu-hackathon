import { analyzeLetter, departmentById, departments } from './letterRouting';
import { downloadBrandedDocument, downloadDataUrl } from './fileUtils';
import type { DocumentValidationReport } from './validation';

export type PortalRole = 'employee' | 'head';
export type PortalDocumentStatus = 'pending' | 'signed' | 'rejected' | 'returned';
export type PortalSection = 'dashboard' | 'exchange' | 'requests' | 'incoming' | 'priorities' | 'signed' | 'sent';
export type PortalDecisionAction = 'approved' | 'rejected' | 'returned';

export type PortalUser = {
  id: string;
  username: string;
  password?: string;
  name: string;
  firstName: string;
  honorific: 'xanım' | 'bəy';
  initials: string;
  role: PortalRole;
  title: string;
  departmentId: string;
  phone: string;
};

export const portalUsers: PortalUser[] = [
  {
    id: 'emp-rasad', username: 'emekdas', password: 'Emekdas2026!',
    name: 'Rəşad Məmmədov', firstName: 'Rəşad', honorific: 'bəy', initials: 'RM', role: 'employee',
    title: 'Baş mütəxəssis', departmentId: 'education', phone: '+994 50 ••• •• 24',
  },
  {
    id: 'head-nigar', username: 'rehber', password: 'Rehber2026!',
    name: 'Nigar Əliyeva', firstName: 'Nigar', honorific: 'xanım', initials: 'NƏ', role: 'head',
    title: 'Şöbə müdiri', departmentId: 'documents', phone: '+994 50 ••• •• 42',
  },
  {
    id: 'head-kamran', username: 'maliyye.rehber', password: 'Maliyye2026!',
    name: 'Kamran Həsənov', firstName: 'Kamran', honorific: 'bəy', initials: 'KH', role: 'head',
    title: 'İdarə rəisi', departmentId: 'finance', phone: '+994 50 ••• •• 18',
  },
  {
    id: 'head-sabina', username: 'beynelxalq', password: 'Beynelxalq2026!',
    name: 'Səbinə Hüseynova', firstName: 'Səbinə', honorific: 'xanım', initials: 'SH', role: 'head',
    title: 'Şöbə müdiri', departmentId: 'international', phone: '+994 50 ••• •• 36',
  },
];

export type EmployeeField = {
  key: string;
  label: string;
  placeholder: string;
  type?: 'text' | 'textarea' | 'date' | 'number' | 'select';
  options?: string[];
  required?: boolean;
  wide?: boolean;
};

export type EmployeeTemplate = {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  category: 'Arayışlar' | 'Ərizələr' | 'Daxili sənədlər';
  departmentId: string;
  duration: string;
  days: number;
  keywords: string[];
  fields: EmployeeField[];
};

export const employeeTemplates: EmployeeTemplate[] = [
  {
    id: 'work-certificate', title: 'İş yerindən arayış', shortTitle: 'İş yerindən arayış',
    description: 'BDU-da çalışdığınızı təsdiq edən rəsmi arayışın hazırlanması üçün müraciət.',
    category: 'Arayışlar', departmentId: 'documents', duration: '1 iş günü', days: 1,
    keywords: ['arayış', 'iş yer', 'çalışdığ', 'viza', 'bank', 'sosial'],
    fields: [
      { key: 'recipient', label: 'Təqdim olunacaq qurum', placeholder: 'Qurumun tam adını yazın', required: true },
      { key: 'purpose', label: 'Arayışın məqsədi', placeholder: 'Məsələn, banka təqdim etmək üçün', required: true },
      { key: 'language', label: 'Sənədin dili', placeholder: '', type: 'select', options: ['Azərbaycan dili', 'İngilis dili'], required: true },
      { key: 'copies', label: 'Nüsxələrin sayı', placeholder: '1', type: 'number', required: true },
      { key: 'note', label: 'Əlavə qeyd', placeholder: 'Xüsusi qeydiniz varsa, əllə yazın', type: 'textarea', wide: true },
    ],
  },
  {
    id: 'annual-leave', title: 'İllik məzuniyyət ərizəsi', shortTitle: 'Məzuniyyət ərizəsi',
    description: 'İllik əsas məzuniyyətin verilməsi üçün rəhbərliyə ünvanlanan ərizə.',
    category: 'Ərizələr', departmentId: 'rector', duration: '2–3 iş günü', days: 3,
    keywords: ['məzuniyyət', 'istirahət', 'illik', 'ərizə'],
    fields: [
      { key: 'leaveType', label: 'Məzuniyyətin növü', placeholder: '', type: 'select', options: ['İllik əsas məzuniyyət', 'Əlavə məzuniyyət', 'Ödənişsiz məzuniyyət'], required: true },
      { key: 'startDate', label: 'Başlanma tarixi', placeholder: '', type: 'date', required: true },
      { key: 'endDate', label: 'Bitmə tarixi', placeholder: '', type: 'date', required: true },
      { key: 'days', label: 'Təqvim günlərinin sayı', placeholder: 'Məsələn, 14', type: 'number', required: true },
      { key: 'substitute', label: 'Əvəzedici əməkdaş', placeholder: 'Ad, soyad və vəzifə', required: true },
      { key: 'reason', label: 'Müraciətin əsaslandırılması', placeholder: 'Məzuniyyət ilə bağlı xahişinizi əllə yazın', type: 'textarea', required: true, wide: true },
    ],
  },
  {
    id: 'business-trip', title: 'Ezamiyyət ərizəsi', shortTitle: 'Ezamiyyət ərizəsi',
    description: 'Daxili və ya xarici xidməti ezamiyyət üçün rəsmi müraciət.',
    category: 'Ərizələr', departmentId: 'rector', duration: '2–3 iş günü', days: 3,
    keywords: ['ezamiyyət', 'xidməti səfər', 'konfrans', 'səfər', 'xarici səfər'],
    fields: [
      { key: 'destination', label: 'Ezamiyyət istiqaməti', placeholder: 'Ölkə, şəhər və təşkilat', required: true },
      { key: 'event', label: 'Tədbirin və ya ezamiyyətin adı', placeholder: 'Ezamiyyətin məqsədini yazın', required: true },
      { key: 'startDate', label: 'Gediş tarixi', placeholder: '', type: 'date', required: true },
      { key: 'endDate', label: 'Qayıdış tarixi', placeholder: '', type: 'date', required: true },
      { key: 'funding', label: 'Maliyyələşmə mənbəyi', placeholder: '', type: 'select', options: ['Universitetin vəsaiti', 'Qəbul edən tərəfin vəsaiti', 'Şəxsi vəsait', 'Qrant layihəsi'], required: true },
      { key: 'reason', label: 'Ezamiyyətin zəruriliyi', placeholder: 'Səfərin məqsədini və gözlənilən nəticəni əllə yazın', type: 'textarea', required: true, wide: true },
    ],
  },
  {
    id: 'salary-certificate', title: 'Əmək haqqı arayışı', shortTitle: 'Əmək haqqı arayışı',
    description: 'Müəyyən dövr üzrə əmək haqqı məlumatlarını əks etdirən arayış.',
    category: 'Arayışlar', departmentId: 'finance', duration: '1–2 iş günü', days: 2,
    keywords: ['əmək haqqı', 'maaş', 'maliyyə arayışı', 'kredit', 'bank'],
    fields: [
      { key: 'recipient', label: 'Təqdim olunacaq qurum', placeholder: 'Bank və ya digər qurumun adı', required: true },
      { key: 'period', label: 'Hesabat dövrü', placeholder: 'Məsələn, son 6 ay', required: true },
      { key: 'purpose', label: 'Arayışın məqsədi', placeholder: 'Məsələn, kredit müraciəti üçün', required: true },
      { key: 'language', label: 'Sənədin dili', placeholder: '', type: 'select', options: ['Azərbaycan dili', 'İngilis dili'], required: true },
      { key: 'note', label: 'Əlavə qeyd', placeholder: 'Əlavə məlumatı əllə qeyd edin', type: 'textarea', wide: true },
    ],
  },
  {
    id: 'personal-copy', title: 'Şəxsi sənədlərin surəti', shortTitle: 'Sənədlərin surəti',
    description: 'Şəxsi dosyedə saxlanılan sənədlərin təsdiqli surətinin verilməsi.',
    category: 'Daxili sənədlər', departmentId: 'documents', duration: '2 iş günü', days: 2,
    keywords: ['surət', 'şəxsi dosye', 'diplom', 'sənədin nüsxəsi', 'əmr'],
    fields: [
      { key: 'documentName', label: 'Tələb olunan sənəd', placeholder: 'Məsələn, işə qəbul əmrinin surəti', required: true, wide: true },
      { key: 'purpose', label: 'Tələb etmə səbəbi', placeholder: 'Surətin nə üçün lazım olduğunu yazın', required: true },
      { key: 'copies', label: 'Surətlərin sayı', placeholder: '1', type: 'number', required: true },
      { key: 'note', label: 'Əlavə qeyd', placeholder: 'Sənədin tarixi və ya nömrəsi kimi məlumatları yazın', type: 'textarea', wide: true },
    ],
  },
  {
    id: 'purchase-request', title: 'Satınalma təklifi', shortTitle: 'Satınalma təklifi',
    description: 'Strukturun ehtiyacları üçün mal və ya xidmətin satın alınması təklifi.',
    category: 'Daxili sənədlər', departmentId: 'finance', duration: '3–5 iş günü', days: 5,
    keywords: ['satınalma', 'avadanlıq', 'ləvazimat', 'proqram lisenziyası', 'xərclər'],
    fields: [
      { key: 'item', label: 'Mal və ya xidmətin adı', placeholder: 'Satın alınacaq məhsulu dəqiq yazın', required: true, wide: true },
      { key: 'quantity', label: 'Sayı / həcmi', placeholder: 'Məsələn, 5 ədəd', required: true },
      { key: 'budget', label: 'Təxmini məbləğ (AZN)', placeholder: '0.00', type: 'number', required: true },
      { key: 'neededBy', label: 'Tələb olunan tarix', placeholder: '', type: 'date', required: true },
      { key: 'reason', label: 'Satınalmanın əsaslandırılması', placeholder: 'Ehtiyacı və istifadə məqsədini əllə yazın', type: 'textarea', required: true, wide: true },
    ],
  },
];

export type DocumentAttachment = {
  name: string;
  size: string;
  dataUrl?: string;
  mimeType?: string;
  content?: string;
};

export type PortalDocumentDecision = {
  action: PortalDecisionAction;
  decidedBy: string;
  deciderName: string;
  decidedAt: string;
  note: string;
};

export type DocumentSignature = {
  signerId: string;
  signerName: string;
  signerTitle: string;
  signedAt: string;
  certificate: string;
  method: 'Asan İmza';
};

export type PortalDocument = {
  id: string;
  subject: string;
  senderName: string;
  senderTitle: string;
  senderId?: string;
  templateId?: string;
  departmentId: string;
  previousDepartmentId?: string;
  receivedAt: string;
  deadline: string;
  content: string;
  category: string;
  source: 'Daxili müraciət' | 'Rəsmi məktub' | 'Tələbə müraciəti';
  status: PortalDocumentStatus;
  attachments: DocumentAttachment[];
  signature?: DocumentSignature;
  decision?: PortalDocumentDecision;
  validation?: DocumentValidationReport;
};

const dayFromNow = (days: number, hour: number, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

export const initialPortalDocuments: PortalDocument[] = [
  {
    id: 'DOC-2026-1051', subject: 'İş yerindən arayışın hazırlanması',
    senderName: 'Rəşad Məmmədov', senderTitle: 'Baş mütəxəssis', senderId: 'emp-rasad', templateId: 'work-certificate',
    departmentId: 'documents', receivedAt: dayFromNow(0, 9, 24), deadline: dayFromNow(1, 17),
    category: 'Əməkdaş arayışı', source: 'Daxili müraciət', status: 'pending',
    content: 'Rəşad Məmmədovun Bakı Dövlət Universitetində baş mütəxəssis vəzifəsində çalışdığı barədə arayışın hazırlanması xahiş olunur. Arayış “YuniBank” ASC-yə bank xidmətləri ilə bağlı təqdim olunacaq. Sənədin Azərbaycan dilində bir nüsxəsi tələb edilir.',
    attachments: [{ name: 'Emekdas-muracieti.pdf', size: '182 KB' }],
  },
  {
    id: 'DOC-2026-1050', subject: 'Rəsmi sorğunun qeydiyyata alınması',
    senderName: 'Aparıcı Təftiş İdarəsi', senderTitle: 'Xarici qurum',
    departmentId: 'documents', receivedAt: dayFromNow(0, 8, 42), deadline: dayFromNow(1, 12),
    category: 'Kargüzarlıq', source: 'Rəsmi məktub', status: 'pending',
    content: 'Universitetin daxili sənəd dövriyyəsi qaydalarının icrası ilə bağlı rəsmi sorğu təqdim edilir. Təcili qeydiyyat tələb olunur. Sorğunun qeydiyyata alınması və icra müddəti barədə məlumatın bir iş günü ərzində göndərilməsi xahiş olunur. Qeydiyyat ərizəsi və sorğu blankı əlavə edilib.',
    attachments: [{ name: 'Resmi-sorgu.pdf', size: '1,4 MB' }, { name: 'Qeydiyyat-erizesi.pdf', size: '520 KB' }],
  },
  {
    id: 'DOC-2026-1049', subject: 'Tədris yükünün təsdiqlənməsi',
    senderName: 'Tətbiqi riyaziyyat və kibernetika fakültəsi', senderTitle: 'Dekanlıq',
    departmentId: 'documents', receivedAt: dayFromNow(0, 8, 15), deadline: dayFromNow(1, 17),
    category: 'Tədris prosesi', source: 'Daxili müraciət', status: 'pending',
    content: 'Növbəti semestr üçün fənn-müəllim bölgüsünün və tədris yükünün təsdiqlənməsi xahiş olunur. Akademik nəticələr və tədris planı əsasında hazırlanmış cədvəl Tədrisin Təşkili və İdarəolunması Mərkəzinə təqdim edilməlidir.',
    attachments: [{ name: 'Tedris-yuku-2027.xlsx', size: '348 KB' }],
  },
  {
    id: 'DOC-2026-1048', subject: 'Təhsil haqqı ödənişlərinin uzlaşdırılması',
    senderName: 'Tələbə E. Quliyev', senderTitle: 'Tələbə',
    departmentId: 'documents', receivedAt: dayFromNow(0, 7, 56), deadline: dayFromNow(2, 16),
    category: 'Maliyyə', source: 'Tələbə müraciəti', status: 'pending',
    content: 'Bank vasitəsilə edilən təhsil haqqı ödənişinin maliyyə sistemində uzlaşdırılması və ödəniş borcunun yoxlanılması xahiş olunur. Ödəniş borcu və bank qəbzinin təsdiqi üçün Maliyyə və Büdcə İdarəsinə göndərilməsi tələb olunur.',
    attachments: [{ name: 'Bank-odeinis-qebzi.pdf', size: '272 KB' }],
  },
  {
    id: 'DOC-2026-1047', subject: 'Erasmus+ əməkdaş mübadiləsi üzrə dəvətnamə',
    senderName: 'Partnyor Universitet', senderTitle: 'Beynəlxalq Ofis',
    departmentId: 'documents', receivedAt: dayFromNow(-1, 16, 20), deadline: dayFromNow(3, 12),
    category: 'Beynəlxalq əməkdaşlıq', source: 'Rəsmi məktub', status: 'pending',
    content: 'Erasmus+ əməkdaş mübadiləsi proqramı üzrə iki müəllimin iştirakı üçün dəvətnamə təqdim olunur. Təcili cavab verilməsi xahiş edilir. Sənədlərin Beynəlxalq Əlaqələr Şöbəsinə göndərilməsi və iştirakçıların təsdiqi tələb olunur.',
    attachments: [{ name: 'Erasmus-devetname.pdf', size: '860 KB' }],
  },
  {
    id: 'DOC-2026-1046', subject: 'Şəxsi sənədlərin surətinin verilməsi',
    senderName: 'Günel Məlikova', senderTitle: 'Mütəxəssis', templateId: 'personal-copy',
    departmentId: 'documents', receivedAt: dayFromNow(-2, 11, 10), deadline: dayFromNow(0, 16),
    category: 'Şəxsi dosye', source: 'Daxili müraciət', status: 'signed',
    content: 'Əməkdaş Günel Məlikovanın şəxsi dosyesində saxlanılan işə qəbul əmrinin təsdiqli surətinin bir nüsxə halında verilməsi xahiş olunur. Surət hüquqi məsləhət üçün təqdim ediləcək.',
    attachments: [{ name: 'Muraciet.pdf', size: '126 KB' }],
    signature: { signerId: 'head-nigar', signerName: 'Nigar Əliyeva', signerTitle: 'Şöbə müdiri', signedAt: dayFromNow(-1, 15, 35), certificate: 'ASAN-DEMO-6F2A91', method: 'Asan İmza' },
  },
  {
    id: 'DOC-2026-1045', subject: 'Tələbələr üçün arayışların hazırlanması',
    senderName: 'Tələbə Xidmətləri Mərkəzi', senderTitle: 'Daxili struktur',
    departmentId: 'documents', receivedAt: dayFromNow(-1, 10, 15), deadline: dayFromNow(4, 17),
    category: 'Kargüzarlıq', source: 'Daxili müraciət', status: 'pending',
    content: 'Tələbələrin müraciətləri əsasında hazırlanmış arayışların reyestrinin qeydiyyata alınması və sənəd nömrələrinin verilməsi xahiş olunur. Reyestrdə on iki tələbənin məlumatları göstərilib.',
    attachments: [{ name: 'Arayis-reyestri.xlsx', size: '195 KB' }],
  },
  {
    id: 'DOC-2026-1044', subject: 'Əmək haqqı arayışının hazırlanması',
    senderName: 'Rəşad Məmmədov', senderTitle: 'Baş mütəxəssis', senderId: 'emp-rasad', templateId: 'salary-certificate',
    departmentId: 'finance', receivedAt: dayFromNow(-3, 13, 5), deadline: dayFromNow(0, 17),
    category: 'Əmək haqqı', source: 'Daxili müraciət', status: 'signed',
    content: 'Son altı ay ərzində əmək haqqı məlumatlarını əks etdirən arayışın banka təqdim olunmaq üçün hazırlanması xahiş olunur. Arayış Azərbaycan dilində bir nüsxə tərtib edilməlidir.',
    attachments: [],
    signature: { signerId: 'head-kamran', signerName: 'Kamran Həsənov', signerTitle: 'İdarə rəisi', signedAt: dayFromNow(-1, 10, 12), certificate: 'ASAN-DEMO-9C4D28', method: 'Asan İmza' },
  },
  {
    id: 'DOC-2026-1043', subject: 'Təqaüd ödənişlərinin təsdiqi',
    senderName: 'Tədrisin Təşkili və İdarəolunması Mərkəzi', senderTitle: 'Daxili struktur',
    departmentId: 'finance', receivedAt: dayFromNow(0, 8, 30), deadline: dayFromNow(1, 14),
    category: 'Təqaüd ödənişi', source: 'Daxili müraciət', status: 'pending',
    content: 'Cari ay üzrə tələbə təqaüd ödənişlərinin siyahı əsasında yoxlanılması və maliyyə icrasının təsdiqlənməsi xahiş olunur. Təcili olaraq ödəniş reyestrinin təsdiqi tələb edilir.',
    attachments: [{ name: 'Teqaed-reyestri.xlsx', size: '422 KB' }],
  },
  {
    id: 'DOC-2026-1042', subject: 'Bank ödənişlərinin gündəlik hesabatı',
    senderName: 'Maliyyə nəzarəti bölməsi', senderTitle: 'Daxili struktur',
    departmentId: 'finance', receivedAt: dayFromNow(-1, 9), deadline: dayFromNow(5, 17),
    category: 'Maliyyə hesabatı', source: 'Daxili müraciət', status: 'pending',
    content: 'Bank ödənişlərinin gündəlik hesabatının hazırlanması və hesabatlarda göstərilən məbləğlərin maliyyə sistemi ilə uzlaşdırılması xahiş olunur.',
    attachments: [{ name: 'Bank-hesabati.pdf', size: '694 KB' }],
  },
  {
    id: 'DOC-2026-1041', subject: 'Orhun proqramı üzrə partnyor razılaşması',
    senderName: 'Orhun Mübadilə Proqramı Ofisi', senderTitle: 'Xarici qurum',
    departmentId: 'international', receivedAt: dayFromNow(0, 9, 10), deadline: dayFromNow(2, 12),
    category: 'Tələbə mübadiləsi', source: 'Rəsmi məktub', status: 'pending',
    content: 'Orhun tələbə mübadiləsi proqramı çərçivəsində partnyor universitetlərlə razılaşmanın yenilənməsi təklif olunur. Learning Agreement nümunələrinin hazırlanması və universitetin iştirak təsdiqinin verilməsi xahiş olunur.',
    attachments: [{ name: 'Orhun-razilasma.pdf', size: '2,1 MB' }],
  },
  {
    id: 'DOC-2026-1040', subject: 'Mevlana mübadilə proqramı hesabatı',
    senderName: 'Beynəlxalq Əlaqələr Şöbəsi', senderTitle: 'Daxili struktur',
    departmentId: 'international', receivedAt: dayFromNow(-4, 15, 30), deadline: dayFromNow(2, 16),
    category: 'Beynəlxalq hesabat', source: 'Daxili müraciət', status: 'signed',
    content: 'Mevlana mübadilə proqramı üzrə iştirakçıların fəaliyyət hesabatının təsdiqlənməsi xahiş olunur. Hesabat ilin sonuna qədər proqram ofisinə təqdim ediləcək.',
    attachments: [{ name: 'Mevlana-hesabat.pdf', size: '1,1 MB' }],
    signature: { signerId: 'head-sabina', signerName: 'Səbinə Hüseynova', signerTitle: 'Şöbə müdiri', signedAt: dayFromNow(-2, 11), certificate: 'ASAN-DEMO-3B7E15', method: 'Asan İmza' },
  },
  {
    id: 'DOC-2026-1039', subject: 'İllik əsas məzuniyyətin verilməsi',
    senderName: 'Rəşad Məmmədov', senderTitle: 'Baş mütəxəssis', senderId: 'emp-rasad', templateId: 'annual-leave',
    departmentId: 'rector', receivedAt: dayFromNow(-8, 10), deadline: dayFromNow(6, 17),
    category: 'Əməkdaş məzuniyyəti', source: 'Daxili müraciət', status: 'signed',
    content: 'Rəşad Məmmədova növbəti ayın 15-dən 29-dək on dörd təqvim günü müddətinə illik əsas məzuniyyətin verilməsi xahiş olunur. İşlərin davamlılığı üçün əvəzedici əməkdaş müəyyən edilib.',
    attachments: [{ name: 'Mezuniyyət-erizesi.pdf', size: '148 KB' }],
    signature: { signerId: 'mock-rector', signerName: 'Rektorluq', signerTitle: 'BDU Rektorluğu', signedAt: dayFromNow(-6, 14), certificate: 'ASAN-DEMO-8A5C31', method: 'Asan İmza' },
  },
];

export function getTemplate(id?: string) {
  return employeeTemplates.find(template => template.id === id);
}

export const formatPortalDate = (value: string, withTime = false) => new Intl.DateTimeFormat('az-AZ', {
  day: '2-digit', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
}).format(new Date(value));

export const formatFullDate = (value: string) => new Intl.DateTimeFormat('az-AZ', {
  day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(value));

export function createEmployeeDocumentText(template: EmployeeTemplate, values: Record<string, string>, user: PortalUser) {
  const rows = template.fields.map(field => `${field.label}: ${values[field.key]?.trim() || '[Əllə doldurulacaq]'}`).join('\n');
  return `BAKI DÖVLƏT UNİVERSİTETİ
${departmentById(user.departmentId).name}

${template.title.toLocaleUpperCase('az-AZ')}

Müraciət edən: ${user.name}
Vəzifə: ${user.title}
Struktur: ${departmentById(user.departmentId).name}

${rows}

Yuxarıda qeyd olunan məlumatlar əsasında müraciətimə baxılmasını xahiş edirəm.

Tarix: ${new Intl.DateTimeFormat('az-AZ').format(new Date())}
Əməkdaş: ${user.name}`;
}

export function getEmployeeAssistantReply(message: string) {
  const text = message.toLocaleLowerCase('az-AZ');
  const ranked = employeeTemplates.map(template => ({
    template,
    score: template.keywords.reduce((score, keyword) => score + (text.includes(keyword) ? (keyword.includes(' ') ? 3 : 2) : 0), 0),
  })).sort((a, b) => b.score - a.score);
  const match = ranked[0];
  if (!match || match.score === 0) {
    return { text: 'Ehtiyacınızı bir cümlə ilə yazın: arayışın məqsədi, məzuniyyət və ya ezamiyyət tarixləri, yaxud tələb etdiyiniz daxili sənəd. Məsələn: “Bank üçün əmək haqqı arayışı lazımdır”.' };
  }
  return {
    templateId: match.template.id,
    text: `Sizin üçün “${match.template.title}” forması uyğundur. Müraciət ${departmentById(match.template.departmentId).name} ünvanına yönləndiriləcək. Şablonu açıb boş sahələri əllə doldura bilərsiniz.`,
  };
}

export type PriorityLevel = 'Təcili' | 'Yüksək' | 'Orta' | 'Adi';
export type PriorityFactor = { label: string; score: number; max: number; detail: string };
export type PriorityAnalysis = { score: number; level: PriorityLevel; factors: PriorityFactor[]; recommendedAction: string };

export function analyzePriority(document: PortalDocument, now = new Date()): PriorityAnalysis {
  const text = `${document.subject} ${document.content}`.toLocaleLowerCase('az-AZ');
  const hoursLeft = (new Date(document.deadline).getTime() - now.getTime()) / 3600000;
  const deadlineScore = hoursLeft <= 0 ? 40 : hoursLeft <= 24 ? 36 : hoursLeft <= 48 ? 31 : hoursLeft <= 72 ? 25 : hoursLeft <= 120 ? 17 : 10;
  const urgentTerms = ['təcili', 'dərhal', 'fövqəladə', 'bir iş günü', 'gündəlik'].filter(term => text.includes(term));
  const urgencyScore = Math.min(20, urgentTerms.length * 9 + (hoursLeft <= 0 ? 10 : 0));
  const legalTerms = ['rəsmi sorğu', 'nazirlik', 'sərəncam', 'qanun', 'icra', 'təsdiq', 'razılaşma'].filter(term => text.includes(term));
  const importanceScore = Math.min(20, 6 + legalTerms.length * 4);
  const impactScore = document.source === 'Rəsmi məktub' ? 10 : document.source === 'Tələbə müraciəti' ? 8 : 6;
  const attachmentScore = document.attachments.length ? 10 : 4;
  const factors: PriorityFactor[] = [
    { label: 'İcra müddəti', score: deadlineScore, max: 40, detail: hoursLeft <= 0 ? 'İcra müddəti keçib' : hoursLeft <= 24 ? 'Son icraya 24 saatdan az qalıb' : `Son icraya ${Math.max(1, Math.ceil(hoursLeft / 24))} gün qalıb` },
    { label: 'Mətnin təcililiyi', score: urgencyScore, max: 20, detail: urgentTerms.length ? `Aşkarlanan ifadələr: ${urgentTerms.join(', ')}` : 'Ayrıca təcili ifadə aşkarlanmayıb' },
    { label: 'Hüquqi və strateji əhəmiyyət', score: importanceScore, max: 20, detail: legalTerms.length ? `İcra və təsdiq göstəriciləri: ${legalTerms.slice(0, 3).join(', ')}` : 'Standart daxili müraciət' },
    { label: 'Təsir dairəsi', score: impactScore, max: 10, detail: document.source === 'Rəsmi məktub' ? 'Xarici qurumla rəsmi yazışma' : document.source === 'Tələbə müraciəti' ? 'Tələbə xidmətinə birbaşa təsir' : 'Universitetin daxili icra prosesi' },
    { label: 'Əlavələrin tamlığı', score: attachmentScore, max: 10, detail: document.attachments.length ? `${document.attachments.length} təsdiqedici əlavə mövcuddur` : 'Əlavə sənəd təqdim edilməyib' },
  ];
  const score = factors.reduce((total, factor) => total + factor.score, 0);
  const level: PriorityLevel = score >= 85 ? 'Təcili' : score >= 70 ? 'Yüksək' : score >= 55 ? 'Orta' : 'Adi';
  return {
    score, level, factors,
    recommendedAction: hoursLeft <= 24 ? 'Sənədin bu gün baxılması və icra qərarının verilməsi tövsiyə olunur.' : score >= 70 ? 'Sənədin növbəti iş mərhələsində prioritet icrası tövsiyə olunur.' : 'Sənəd standart icra növbəsində saxlanıla bilər.',
  };
}

export function summarizeDocument(document: PortalDocument) {
  const outcomeAction = document.status === 'signed'
    ? 'Sənəd imzalanıb. Növbəti addım imzalı nüsxənin müəllifə təqdim edilməsidir.'
    : document.status === 'rejected'
      ? 'İmtina qərarı və əsaslandırma müəllifə göndərilib.'
      : document.status === 'returned'
        ? 'Sənəd düzəliş qeydi ilə müəllifə qaytarılıb.'
        : '';
  const template = getTemplate(document.templateId);
  if (template) {
    const lines = document.content.split('\n');
    const details = template.fields.filter(field => field.key !== 'note').map(field => lines.find(line => line.startsWith(`${field.label}:`))).filter((line): line is string => Boolean(line));
    return {
      text: `${document.senderName} (${document.senderTitle}) “${template.title}” üçün müraciət təqdim edib. ${details.slice(0, 3).join('. ')}.`,
      action: outcomeAction || (template.category === 'Ərizələr' ? 'Ərizənin məzmununa baxılması və rəhbər qərarının Asan İmza ilə təsdiqlənməsi tələb olunur.' : 'Müraciətin yoxlanılması və tələb olunan sənədin hazırlanaraq imzalanması tələb olunur.'),
      keyPoints: [document.category, `Son icra: ${formatPortalDate(document.deadline)}`, `${document.attachments.length} əlavə sənəd`],
    };
  }
  const sentences = document.content.split(/(?<=[.!?])\s+/).map(sentence => sentence.trim()).filter(Boolean);
  const actionWords = ['xahiş', 'tələb', 'təqdim', 'təsdiq', 'hazırlan'];
  const actionSentence = sentences.find(sentence => actionWords.some(word => sentence.toLocaleLowerCase('az-AZ').includes(word))) || sentences[0] || document.content;
  const context = sentences.find(sentence => sentence !== actionSentence) || '';
  const summary = `${actionSentence}${context ? ` ${context}` : ''}`;
  return {
    text: summary.length > 340 ? `${summary.slice(0, 337).trim()}…` : summary,
    action: outcomeAction || 'Müraciətin məzmununa baxılması və müvafiq icra qərarının verilməsi tələb olunur.',
    keyPoints: [document.category, `Son icra: ${formatPortalDate(document.deadline)}`, `${document.attachments.length} əlavə sənəd`],
  };
}

export function analyzePortalRoute(document: PortalDocument) {
  const template = getTemplate(document.templateId);
  if (template) {
    return {
      departmentId: template.departmentId,
      confidence: 96,
      correct: document.departmentId === template.departmentId,
      rationale: `Əməkdaş müraciətinin növünə uyğun icraçı: ${departmentById(template.departmentId).name}.`,
    };
  }
  const analysis = analyzeLetter({ subject: document.subject, content: document.content, currentDepartmentId: document.departmentId });
  const knownCategory = document.category === 'Kargüzarlıq';
  const departmentId = knownCategory && analysis.status === 'review' ? 'documents' : analysis.recommendedDepartmentId;
  return {
    departmentId,
    confidence: knownCategory && analysis.status === 'review' ? 82 : analysis.confidence,
    correct: document.departmentId === departmentId,
    rationale: analysis.rationale,
  };
}

export function createEmployeeRequest(template: EmployeeTemplate, values: Record<string, string>, user: PortalUser, sequence: number): PortalDocument {
  const now = new Date();
  const deadline = new Date(now);
  deadline.setDate(deadline.getDate() + template.days);
  deadline.setHours(17, 0, 0, 0);
  const id = `EMP-${now.getFullYear()}-${String(sequence).padStart(4, '0')}`;
  return {
    id, subject: template.title, senderName: user.name, senderTitle: user.title, senderId: user.id, templateId: template.id,
    departmentId: template.departmentId, receivedAt: now.toISOString(), deadline: deadline.toISOString(),
    content: createEmployeeDocumentText(template, values, user), category: template.category === 'Arayışlar' ? 'Əməkdaş arayışı' : template.category === 'Ərizələr' ? 'Əməkdaş ərizəsi' : 'Daxili xidməti sənəd',
    source: 'Daxili müraciət', status: 'pending', attachments: [],
  };
}

export function portalDocumentStatusLabel(document: PortalDocument) {
  if (document.status === 'signed') return document.decision?.action === 'approved' ? 'Viza qoyulub' : 'İmzalanıb';
  if (document.status === 'rejected') return 'İmtina edilib';
  if (document.status === 'returned') return 'Düzəlişə qaytarılıb';
  return 'İcra gözləyir';
}

export function getAttachmentText(document: PortalDocument, attachment: DocumentAttachment) {
  return attachment.content || `BAKI DÖVLƏT UNİVERSİTETİ\n${document.id} · ${document.subject}\n\nQOŞMA: ${attachment.name}\nÖlçü: ${attachment.size}\n\n${document.content}\n\nBu, demo mühitində qoşmanın oxuna bilən mətn nüsxəsidir.`;
}

export async function downloadPortalAttachment(document: PortalDocument, attachment: DocumentAttachment) {
  if (attachment.dataUrl) {
    downloadDataUrl(attachment.dataUrl, attachment.name);
    return;
  }
  const baseName = attachment.name.replace(/\.[^.]+$/, '');
  await downloadBrandedDocument(getAttachmentText(document, attachment), `${baseName}-demo`, {
    subtitle: 'Sənəd əlavəsi',
    reference: document.id,
    metadata: [{ label: 'Qoşma', value: `${attachment.name} · ${attachment.size}` }],
    footer: `${document.id} · Bakı Dövlət Universiteti`,
  });
}

export async function downloadPortalDocument(document: PortalDocument) {
  const signature = document.signature ? `\n\nİMZA TƏSDİQİ\n${document.signature.signerName} — ${document.signature.signerTitle}\n${document.signature.method} · ${formatFullDate(document.signature.signedAt)}\nTəsdiq kodu: ${document.signature.certificate}` : '';
  const decision = document.decision ? `\n\nQƏRAR\n${portalDocumentStatusLabel(document)}\n${document.decision.deciderName} · ${formatFullDate(document.decision.decidedAt)}\nQeyd: ${document.decision.note}` : '';
  const text = `${document.content}\n\n${document.senderName}\n${document.senderTitle}${decision}${signature}`;
  await downloadBrandedDocument(text, `${document.id}${document.signature ? '-imzalanib' : ''}`, {
    title: document.subject,
    subtitle: 'Rəsmi sənəd mübadiləsi',
    reference: `${document.id} · ${formatFullDate(document.receivedAt)}`,
    metadata: [
      { label: 'Göndərən', value: `${document.senderName} · ${document.senderTitle}` },
      { label: 'İcraçı struktur', value: departmentById(document.departmentId).name },
      { label: 'Son icra tarixi', value: formatFullDate(document.deadline) },
    ],
    footer: `${document.id} · Bakı Dövlət Universiteti`,
  });
}

export const departmentName = (id: string) => departmentById(id).name;
export const portalDepartments = departments;
