import {
  createApplicationDocument,
  getApplicationTemplate,
  type ApplicationTemplateId,
  type ApplicationValues,
} from './applicationTemplates';
import { downloadBrandedDocument } from './fileUtils';
import { studentProfile } from './studentProfile';

export type DocumentKind = 'transcript' | 'certificate' | 'application';

export type RequestForm = {
  purpose: string;
  purposeDetails: string;
  language: 'Azərbaycan dili' | 'İngilis dili';
  format: 'Elektron (PDF)' | 'Çap sənəd';
  copies: number;
  recipient: string;
  note: string;
};

export type StudentRequest = {
  id: string;
  kind: DocumentKind;
  createdAt: string;
  status: 'Hazırdır' | 'İcra olunur' | 'Göndərildi';
  destination: string;
  form: RequestForm;
  templateId?: ApplicationTemplateId;
  applicationValues?: ApplicationValues;
};

export type DocumentConfig = {
  kind: DocumentKind;
  title: string;
  description: string;
  meta: string;
  destination: string;
  destinationDetail: string;
  duration: string;
  purposes: string[];
};

export const emptyForm: RequestForm = {
  purpose: '',
  purposeDetails: '',
  language: 'Azərbaycan dili',
  format: 'Elektron (PDF)',
  copies: 1,
  recipient: '',
  note: '',
};

export const documentConfigs: Record<DocumentKind, DocumentConfig> = {
  transcript: {
    kind: 'transcript',
    title: 'Transkript',
    description: 'Fənnlər, kreditlər və akademik nəticələr haqqında rəsmi sənəd',
    meta: '1–2 iş günü',
    destination: 'Tədris Departamenti',
    destinationDetail: 'Sənəd fakültə dekanlığı tərəfindən təsdiqləndikdən sonra Tədris Departamentinə ötürülür.',
    duration: '1–2 iş günü',
    purposes: ['Magistraturaya qəbul', 'İşə müraciət', 'Xarici universitetə müraciət', 'Digər'],
  },
  certificate: {
    kind: 'certificate',
    title: 'Arayış',
    description: 'BDU-da təhsil aldığınızı təsdiqləyən rəsmi arayış',
    meta: '1 iş günü',
    destination: 'Tələbə Xidmətləri Mərkəzi',
    destinationDetail: 'Tələb avtomatik olaraq Tələbə Xidmətləri Mərkəzinə yönləndirilir və hazır olduqda bildiriş gəlir.',
    duration: '1 iş günü',
    purposes: ['İş yerinə təqdim etmək üçün', 'Viza üçün', 'Sosial müavinət üçün', 'Hərbi komissarlıq üçün', 'Digər'],
  },
  application: {
    kind: 'application',
    title: 'Ərizə',
    description: 'BDU qaydalarına uyğun 8 hazır və əllə doldurulan ərizə forması',
    meta: '8 hazır şablon',
    destination: 'Fakültə Dekanlığı',
    destinationDetail: `${studentProfile.faculty} fakültəsinin dekanlığına yönləndirilir.`,
    duration: '2–3 iş günü',
    purposes: ['Akademik məzuniyyət', 'Dərsdən azad olunma', 'Yataqxana ilə bağlı', 'Digər'],
  },
};

export const initialRequests: StudentRequest[] = [
  {
    id: 'BDU-2026-0142',
    kind: 'certificate',
    createdAt: '17.12.2026',
    status: 'Hazırdır',
    destination: 'Tələbə Xidmətləri Mərkəzi',
    form: { ...emptyForm, purpose: 'İş yerinə təqdim etmək üçün', recipient: 'Azintech MMC' },
  },
  {
    id: 'BDU-2026-0138',
    kind: 'transcript',
    createdAt: '12.12.2026',
    status: 'İcra olunur',
    destination: 'Tədris Departamenti',
    form: { ...emptyForm, purpose: 'Magistraturaya qəbul', language: 'İngilis dili' },
  },
];

const today = () => new Intl.DateTimeFormat('az-AZ', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
}).format(new Date());

export function createDocumentText(
  kind: DocumentKind,
  form: RequestForm,
  templateId?: ApplicationTemplateId,
  applicationValues: ApplicationValues = {},
): string {
  if (kind === 'application' && templateId) {
    return createApplicationDocument(templateId, applicationValues);
  }

  const purpose = form.purpose === 'Digər'
    ? form.purposeDetails?.trim() || '[Təqdim olunma məqsədini ətraflı yazın]'
    : form.purpose || '[Sənədin təqdim olunma məqsədi]';
  const recipient = form.recipient || '[Təqdim olunacaq qurumun adı]';
  const note = form.note || '[Müraciətinizin mətnini və xahişinizi burada qeyd edin]';

  if (kind === 'transcript') {
    return `BAKI DÖVLƏT UNİVERSİTETİ
${studentProfile.faculty} fakültəsi

TRANSKRİPT

Tələbə: ${studentProfile.fullName}
Təhsil səviyyəsi: Bakalavriat
İxtisas: ${studentProfile.specialty}
Qəbul ili: ${studentProfile.admissionYear}
Tədris dili: Azərbaycan dili
Sənədin dili: ${form.language}
Təqdim olunma məqsədi: ${purpose}

Fənnin adı                         Kredit       Yekun bal
────────────────────────────────────────────────────────
[Fənnlər və akademik nəticələr LMS bazasından avtomatik əlavə olunacaq]

Sənəd ${today()} tarixində elektron şəkildə tərtib olunub.
Dekanlıq və Tədris Departamenti tərəfindən təsdiqlənir.`;
  }

  if (kind === 'certificate') {
    return `BAKI DÖVLƏT UNİVERSİTETİ

ARAYIŞ

Tarix: ${today()}
Arayışın nömrəsi: [Avtomatik təyin olunacaq]
Təqdim olunur: ${recipient}

Bu arayış ${studentProfile.fullName} şəxsin Bakı Dövlət Universitetinin ${studentProfile.faculty} fakültəsində, “${studentProfile.specialty}” ixtisası üzrə bakalavr təhsili alan tələbə olduğunu təsdiq edir.

Arayış ${purpose.toLocaleLowerCase('az-AZ')} məqsədi ilə verilir.

Sənədin dili: ${form.language}
Nüsxələrin sayı: ${form.copies}

Tələbə Xidmətləri Mərkəzi`;
  }

  return `Bakı Dövlət Universitetinin
${studentProfile.faculty} fakültəsinin dekanına
“${studentProfile.specialty}” ixtisasının tələbəsi
${studentProfile.fullName} tərəfindən

ƏRİZƏ

Mövzu: ${purpose}

${note}

Xahiş edirəm ki, müraciətimə müvafiq qanunvericilik və universitetin daxili qaydaları əsasında baxılsın.

Tarix: ${today()}
İmza: ${studentProfile.fullName}`;
}

export type AssistantReply = {
  text: string;
  kind?: DocumentKind;
  purpose?: string;
  templateId?: ApplicationTemplateId;
};

const includesAny = (text: string, words: string[]) => words.some(word => text.includes(word));

export function getAssistantReply(message: string): AssistantReply {
  const text = message.toLocaleLowerCase('az-AZ');

  if (includesAny(text, ['transkript', 'transkrib', 'akademik nətic', 'qiymət cədvəl', 'fənnlərin qiymət'])) {
    return {
      kind: 'transcript',
      purpose: includesAny(text, ['magistr', 'yüksək təhsil']) ? 'Magistraturaya qəbul' : 'İşə müraciət',
      text: 'Sizə Transkript lazımdır. Tələb Tədris Departamentinə yönləndirilir, fakültə dekanlığı isə akademik məlumatları təsdiqləyir. Hazırlanma müddəti 1–2 iş günüdür. Aşağıdakı şablondan istifadə edə və ya seçimi birbaşa forma əlavə edə bilərsiniz.',
    };
  }

  if (includesAny(text, ['arayış', 'arayis', 'tələbə olduğ', 'telebe olduğ', 'iş yeri', 'iş yerinə', 'viza', 'viza üçün', 'müavinət', 'hərbi komissar'])) {
    const purpose = includesAny(text, ['viza', 'səfər'])
      ? 'Viza üçün'
      : includesAny(text, ['müavinət', 'sosial'])
        ? 'Sosial müavinət üçün'
        : includesAny(text, ['hərbi', 'komissar'])
          ? 'Hərbi komissarlıq üçün'
          : 'İş yerinə təqdim etmək üçün';
    return {
      kind: 'certificate',
      purpose,
      text: `Sizə Arayış lazımdır. Tələb birbaşa Tələbə Xidmətləri Mərkəzinə göndərilir və sənəd adətən 1 iş günü ərzində hazır olur. Məqsəd: ${purpose}. Hazır şablonu aşağıdan endirə və ya məlumatları avtomatik forma keçirə bilərsiniz.`,
    };
  }

  if (includesAny(text, ['ərizə', 'erize', 'müraciət', 'muraciet', 'akademik', 'məzuniyyət', 'bərpa', 'köçür', 'ixtisas dəyiş', 'mübadilə', 'erasmus', 'mevlana', 'orhun', 'etiraz', 'əcnəbi', 'xarici tələbə', 'azad olun'])) {
    let templateId: ApplicationTemplateId = 'general';
    if (includesAny(text, ['akademik', 'məzuniyyət']) && includesAny(text, ['qayıt', 'qayıdış'])) templateId = 'academic-return';
    else if (includesAny(text, ['akademik', 'məzuniyyət'])) templateId = 'academic-leave';
    else if (includesAny(text, ['bərpa'])) templateId = 'reinstatement';
    else if (includesAny(text, ['köçür', 'ixtisas dəyiş', 'təhsilalma forması'])) templateId = 'transfer';
    else if (includesAny(text, ['mübadilə', 'erasmus', 'mevlana', 'orhun'])) templateId = 'exchange';
    else if (includesAny(text, ['etiraz', 'imtahan nətic'])) templateId = 'exam-appeal';
    else if (includesAny(text, ['əcnəbi', 'xarici tələbə', 'xarici vətəndaş'])) templateId = 'foreign-admission';
    const template = getApplicationTemplate(templateId)!;
    return {
      kind: 'application',
      purpose: template.title,
      templateId,
      text: `Sizin üçün “${template.title}” forması uyğundur. Ünvan: ${template.destination}. Hazır formada yalnız boş sahələri əllə doldurmalısınız; sabit başlıqlar və ərizə mətninin quruluşu artıq hazırdır.`,
    };
  }

  if (includesAny(text, ['salam', 'salam əleyküm', 'əleyküm salam'])) {
    return { text: 'Salam! Ehtiyacınızı bir cümlə ilə yazın. Məsələn: “İş yeri üçün tələbə olduğuma dair sənəd lazımdır” və ya “Magistratura üçün qiymətlərimi göstərən sənəd istəyirəm”.' };
  }

  if (includesAny(text, ['təşəkkür', 'tesekkur', 'sağ ol', 'sağol'])) {
    return { text: 'Buyurun! İstəsəniz, uyğun sənəd növünü seçib məlumatları forma əlavə edə bilərsiniz.' };
  }

  return { text: 'Sizi doğru quruma yönləndirməyim üçün sənədin nə üçün lazım olduğunu yazın. Məsələn: “İş yeri üçün arayış lazımdır”, “Magistratura üçün transkript istəyirəm” və ya “Akademik məzuniyyət üçün ərizə yazmalıyam”.' };
}

export async function downloadDocument(
  kind: DocumentKind,
  form: RequestForm,
  templateId?: ApplicationTemplateId,
  applicationValues: ApplicationValues = {},
) {
  const text = createDocumentText(kind, form, templateId, applicationValues);
  await downloadBrandedDocument(text, `BDU-${templateId || kind}-sabloni`, {
    subtitle: templateId ? getApplicationTemplate(templateId)?.title : documentConfigs[kind].title,
    footer: 'Bakı Dövlət Universiteti · Tələbə sənəd xidməti',
  });
}
