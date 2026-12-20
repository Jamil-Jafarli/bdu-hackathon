import { createHash } from 'node:crypto';
import { employeeTemplates, type PortalDocument } from '../src/portalData';
import type {
  ValidationCategory,
  ValidationClassification,
  ValidationFinding,
  ValidationSeverity,
} from '../src/validation';

export function documentFingerprint(document: PortalDocument) {
  const relevant = {
    id: document.id,
    subject: document.subject,
    senderName: document.senderName,
    senderTitle: document.senderTitle,
    departmentId: document.departmentId,
    receivedAt: document.receivedAt,
    content: document.content,
    category: document.category,
    source: document.source,
    templateId: document.templateId,
    attachments: document.attachments.map(attachment => ({ name: attachment.name, size: attachment.size, content: attachment.content || '' })),
  };
  return createHash('sha256').update(JSON.stringify(relevant)).digest('hex');
}

export function deterministicValidation(document: PortalDocument): ValidationFinding[] {
  const findings: ValidationFinding[] = [];
  const add = (
    id: string,
    title: string,
    explanation: string,
    section: string,
    recommendation: string,
    severity: ValidationSeverity,
    classification: ValidationClassification,
    category: ValidationCategory,
    evidence?: string,
  ) => findings.push({ id, title, explanation, section, recommendation, severity, classification, category, source: 'rule', evidence });

  if (!document.subject.trim()) {
    add('mandatory-title', 'Sənədin başlığı yoxdur', 'Sənədin adı və növü müəyyən edilmir.', 'Başlıq', 'Sənədin növünü və məzmununu ifadə edən rəsmi başlıq əlavə edin.', 'high', 'confirmed_error', 'mandatory');
  }
  if (!document.senderName.trim()) {
    add('mandatory-sender', 'Göndərən məlumatı yoxdur', 'Müraciətin müəllifi və ya göndərən qurum göstərilməyib.', 'Göndərən', 'Göndərən şəxsin və ya qurumun tam adını əlavə edin.', 'high', 'confirmed_error', 'mandatory');
  }
  if (!document.departmentId.trim()) {
    add('mandatory-recipient', 'Alıcı struktur müəyyən edilməyib', 'Sənədin icraçı strukturu boşdur.', 'Ünvan / alıcı', 'Sənədin ünvanlandığı qurumu və ya universitet strukturunu göstərin.', 'high', 'confirmed_error', 'mandatory');
  }
  if (document.content.trim().length < 40) {
    add('structural-content', 'Sənədin mətni natamamdır', 'Mətn icra qərarı vermək üçün kifayət qədər məzmun daşımır.', 'Əsas mətn', 'Müraciətin əsasını, xahişi və zəruri rekvizitləri tam göstərin.', 'high', 'confirmed_error', 'structural');
  }
  if (/\[Əllə doldurulacaq\]|_{4,}/.test(document.content)) {
    add('mandatory-placeholders', 'Doldurulmamış sahələr qalıb', 'Sənədin mətnində boş sahə placeholdere və ya doldurulmamış xəttlər mövcuddur.', 'Müraciət rekvizitləri', 'Bütün mütləq sahələri doldurun və placeholder mətnlərini silin.', 'high', 'confirmed_error', 'mandatory');
  }

  if (document.source === 'Rəsmi məktub') {
    if (!/(?:^|\n)\s*Tarix\s*:\s*\S+/i.test(document.content)) {
      add('official-date', 'Göndərən sənədin tarixi göstərilməyib', 'Daxil olma tarixi sistemdə mövcuddur, lakin orijinal məktubun öz tarix rekviziti mətnində aşkarlanmadı.', 'Sənəd rekvizitləri', 'Orijinal məktubun tərtib tarixini “Tarix: …” formatında əlavə edin.', 'high', 'confirmed_error', 'mandatory');
    }
    if (!/(?:Qeydiyyat|Sənəd)(?:ın|in|ün|un)?\s+(?:nömrəsi|№)|Qeydiyyat\s*№/i.test(document.content)) {
      add('official-registration', 'Göndərənin qeydiyyat nömrəsi aşkarlanmadı', 'Daxili sistem nömrəsi göndərən qurumun məktub nömrəsini əvəz etmir.', 'Sənəd rekvizitləri', 'Göndərən qurumun məktub və ya qeydiyyat nömrəsini daxil edin.', 'high', 'confirmed_error', 'mandatory');
    }
    if (!document.signature) {
      add('official-signature-review', 'İmza və möhür vizual yoxlama tələb edir', 'Mətndə elektron imza təsdiqi yoxdur. Qoşmada imza və ya möhür ola bilər, lakin oxuna bilən sübut təqdim olunmayıb.', 'İmza / möhür sahəsi', 'Məsul əməkdaş orijinal nüsxədə tələb olunan imzanı və məcburi olduğu halda möhürü vizual yoxlamalıdır.', 'medium', 'human_verification', 'mandatory');
    }
  } else if (!/(?:^|\n)\s*Tarix\s*:\s*\S+/i.test(document.content)) {
    add('request-date', 'Müraciətin tərtib tarixi yoxdur', 'Daxili müraciətin mətnində tərtib tarixi aşkarlanmadı.', 'Sənədin son hissəsi', 'Müraciətin tərtib tarixini əlavə edin.', 'medium', 'confirmed_error', 'mandatory');
  }

  const template = employeeTemplates.find(candidate => candidate.id === document.templateId);
  if (template) {
    if (!document.content.includes('BAKI DÖVLƏT UNİVERSİTETİ')) {
      add('template-header', 'Universitet başlığı şablon tələbinə uyğun deyil', 'Seçilmiş daxili formada universitetin institusional başlığı aşkarlanmadı.', 'Sənəd başlığı', `“${template.title}” üçün sistemdəki rəsmi şablonu istifadə edin.`, 'medium', 'confirmed_error', 'structural');
    }
    for (const field of template.fields.filter(candidate => candidate.required)) {
      const row = document.content.split('\n').find(line => line.startsWith(`${field.label}:`));
      const fieldValue = row?.slice(field.label.length + 1).trim();
      if (!row || !fieldValue || fieldValue === '[Əllə doldurulacaq]') {
        add(`template-${template.id}-${field.key}`, `Mütləq sahə boşdur: ${field.label}`, `“${template.title}” üçün tələb olunan sahə mətnə daxil edilməyib və ya boş saxlanılıb.`, field.label, `${field.label} sahəsini düzgün məlumatla doldurun.`, 'high', 'confirmed_error', 'mandatory');
      }
    }
  }

  if (/əlavə(?:lər| edilib| olunub| sənəd)/i.test(document.content) && document.attachments.length === 0) {
    add('referenced-attachments', 'İstinad edilən əlavə sənəd təqdim olunmayıb', 'Mətndə qoşmadan bəhs edilir, lakin sistemdə heç bir əlavə sənəd qeydiyyata alınmayıb.', 'Qoşmalar', 'İstinad olunan sənədləri əlavə edin və ya mətni faktiki vəziyyətə uyğun düzəldin.', 'high', 'confirmed_error', 'attachment');
  }
  if (document.attachments.some(attachment => !attachment.content && !attachment.dataUrl)) {
    add('attachment-content-review', 'Qoşmaların məzmunu insan yoxlaması tələb edir', 'Qoşma adları qeydiyyatdadır, lakin bütün faylların oxuna bilən mətn və ya rəqəmsal məzmunu mövcud deyil.', 'Qoşmalar', 'Məsul əməkdaş qoşmaları açıb məzmun, imza, möhür və istinadların uyğunluğunu yoxlamalıdır.', 'medium', 'human_verification', 'attachment');
  }

  const start = labeledDate(document.content, 'Başlanma tarixi');
  const end = labeledDate(document.content, 'Bitmə tarixi');
  if (start && end && start > end) {
    add('date-contradiction', 'Tarixlər bir-biri ilə ziddiyyət təşkil edir', 'Bitmə tarixi başlanma tarixindən əvvəl göstərilib.', 'Müraciət dövrü', 'Başlanma və bitmə tarixlərini düzəldin.', 'high', 'confirmed_error', 'administrative', `${start} — ${end}`);
  }

  if (/\b(?:maddə|qanun|qaydalar|normativ|bölmə)\b/i.test(document.content)) {
    add('legal-reference-review', 'Hüquqi istinadların mənbə üzrə təsdiqi tələb olunur', 'Mətndə hüquqi və ya inzibati istinadlar var. Avtomatik yoxlama istinadların qüvvədə olan rəsmi mətnini təsdiqləmir.', 'Hüquqi əsaslar', 'İstinadların adını, maddə/bölmə nömrəsini və qüvvədə olan rəsmi mənbə ilə uyğunluğunu insan tərəfindən yoxlayın.', 'medium', 'human_verification', 'legal');
  }

  return findings;
}

function labeledDate(content: string, label: string) {
  const row = content.split('\n').find(line => line.startsWith(`${label}:`));
  const value = row?.slice(label.length + 1).trim().match(/\d{4}-\d{2}-\d{2}/)?.[0];
  return value || '';
}
