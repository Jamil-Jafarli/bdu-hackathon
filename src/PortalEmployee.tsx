import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  CircleCheckBig,
  CircleX,
  Clock3,
  Download,
  Eye,
  FileBadge,
  FileCheck2,
  FileText,
  Files,
  Inbox,
  Info,
  MessageCircleMore,
  Plane,
  Plus,
  Search,
  Send,
  Sparkles,
  Undo2,
  WalletCards,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  createEmployeeDocumentText,
  departmentName,
  downloadPortalDocument,
  employeeTemplates,
  formatFullDate,
  formatPortalDate,
  getEmployeeAssistantReply,
  getTemplate,
  portalDocumentStatusLabel,
  type EmployeeTemplate,
  type PortalDocument,
  type PortalSection,
  type PortalUser,
} from './portalData';

type Props = {
  user: PortalUser;
  documents: PortalDocument[];
  section: PortalSection;
  onSectionChange: (section: PortalSection) => void;
  onCreate: (templateId: string, values: Record<string, string>) => Promise<PortalDocument>;
  onSelect: (id: string) => void;
};

type ComposerStage = 'choose' | 'fill' | 'preview' | 'success';
type ChatMessage = { id: string; sender: 'assistant' | 'user'; text: string; templateId?: string };

const templateIcons: Record<string, LucideIcon> = {
  'work-certificate': FileBadge,
  'annual-leave': CalendarDays,
  'business-trip': Plane,
  'salary-certificate': WalletCards,
  'personal-copy': Files,
  'purchase-request': BriefcaseBusiness,
};

export default function PortalEmployee({ user, documents, section, onSectionChange, onCreate, onSelect }: Props) {
  const [composerStage, setComposerStage] = useState<ComposerStage>('choose');
  const [templateId, setTemplateId] = useState<string>();
  const [values, setValues] = useState<Record<string, string>>({});
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState<PortalDocument | null>(null);
  const [templateQuery, setTemplateQuery] = useState('');
  const [category, setCategory] = useState('Hamısı');
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'pending' | 'signed' | 'rejected' | 'returned'>('all');
  const [botOpen, setBotOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 'welcome', sender: 'assistant', text: `Salam, ${user.firstName}! Hansı sənədin lazım olduğunu yazın. Mən uyğun formanı və icraçı strukturu sizə göstərəcəyəm.` }]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const ownDocuments = documents.filter(document => document.senderId === user.id).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const selectedTemplate = getTemplate(templateId);
  const activeCount = ownDocuments.filter(document => document.status === 'pending').length;
  const signedCount = ownDocuments.filter(document => document.status === 'signed').length;
  const requiredComplete = selectedTemplate ? selectedTemplate.fields.every(field => !field.required || (values[field.key]?.trim() && (field.type !== 'number' || Number(values[field.key]) > 0))) : false;
  const invalidDates = Boolean(selectedTemplate && values.startDate && values.endDate && values.endDate < values.startDate);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, chatBusy]);

  const openComposer = (id?: string) => {
    setTemplateId(id);
    setValues({});
    setAccepted(false);
    setSubmitted(null);
    setComposerStage(id ? 'fill' : 'choose');
    setBotOpen(false);
    onSectionChange('exchange');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectTemplate = (template: EmployeeTemplate) => {
    setTemplateId(template.id);
    setValues({});
    setAccepted(false);
    setComposerStage('fill');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitRequest = async () => {
    if (!selectedTemplate || !accepted || !requiredComplete || invalidDates || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const request = await onCreate(selectedTemplate.id, values);
      setSubmitted(request);
      setComposerStage('success');
      setAccepted(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Sənəd göndərilə bilmədi. Yenidən cəhd edin.');
    } finally {
      setSubmitting(false);
    }
  };

  const sendMessage = (preset?: string) => {
    const value = (preset ?? chatInput).trim();
    if (!value || chatBusy) return;
    setMessages(previous => [...previous, { id: `user-${Date.now()}`, sender: 'user', text: value }]);
    setChatInput('');
    setChatBusy(true);
    window.setTimeout(() => {
      const reply = getEmployeeAssistantReply(value);
      setMessages(previous => [...previous, { id: `assistant-${Date.now()}`, sender: 'assistant', text: reply.text, templateId: reply.templateId }]);
      setChatBusy(false);
    }, 650);
  };

  const filteredTemplates = employeeTemplates.filter(template => {
    const matchesQuery = `${template.title} ${template.description}`.toLocaleLowerCase('az-AZ').includes(templateQuery.toLocaleLowerCase('az-AZ'));
    return matchesQuery && (category === 'Hamısı' || template.category === category);
  });

  const filteredHistory = ownDocuments.filter(document => {
    const matchesQuery = `${document.id} ${document.subject} ${departmentName(document.departmentId)}`.toLocaleLowerCase('az-AZ').includes(historyQuery.toLocaleLowerCase('az-AZ'));
    return matchesQuery && (historyFilter === 'all' || document.status === historyFilter);
  });

  const status = (document: PortalDocument) => <span className={`portal-status ${document.status}`}>{document.status === 'signed' ? <CheckCheck size={13} /> : document.status === 'rejected' ? <CircleX size={13} /> : document.status === 'returned' ? <Undo2 size={13} /> : <Clock3 size={13} />}{document.status === 'pending' ? 'İcra olunur' : portalDocumentStatusLabel(document)}</span>;

  const documentTable = (items: PortalDocument[], compact = false) => items.length ? (
    <div className="portal-table-scroll">
      <table className="portal-data-table portal-employee-table">
        <thead><tr><th>Sənəd / Müraciət №</th><th>Tarix</th><th>İcraçı struktur</th><th>Status</th><th aria-label="Əməliyyatlar" /></tr></thead>
        <tbody>{items.map(document => {
          const Icon = templateIcons[document.templateId || ''] || FileText;
          return <tr key={document.id}>
            <td><button className="portal-document-name" type="button" onClick={() => onSelect(document.id)}><span><Icon size={19} /></span><span><strong>{document.subject}</strong><small>{document.id}</small></span></button></td>
            <td>{formatPortalDate(document.receivedAt)}</td><td>{departmentName(document.departmentId)}</td><td>{status(document)}</td>
            <td><div className="portal-row-actions"><button type="button" aria-label={`${document.id} sənədinə bax`} title="Sənədə bax" onClick={() => onSelect(document.id)}><Eye size={17} /></button>{document.status === 'signed' && <button type="button" aria-label={`${document.id} imzalı sənədini endir`} title="İmzalı sənədi endir" onClick={() => downloadPortalDocument(document)}><Download size={17} /></button>}</div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  ) : <div className="portal-empty-state"><Inbox size={34} /><h3>Müraciət tapılmadı</h3><p>Axtarışı dəyişin və ya yeni sənəd yaradın.</p>{!compact && <button className="portal-primary-button" type="button" onClick={() => openComposer()}><Plus size={16} /> Yeni sənəd</button>}</div>;

  const dashboard = () => (
    <>
      <div className="portal-page-title"><div><span className="portal-breadcrumb">İş masası <ChevronRight size={12} /> Əməkdaş paneli</span><h1>Xoş gəldiniz, {user.firstName}</h1><p>Sənəd müraciətlərinizi yaradın və icra prosesini bir yerdən izləyin.</p></div><button className="portal-primary-button" type="button" onClick={() => openComposer()}><Plus size={17} /> Yeni sənəd</button></div>
      <section className="portal-employee-welcome">
        <div><span className="portal-welcome-label"><Sparkles size={14} /> Rəqəmsal sənəd mübadiləsi</span><h2>Sənəd işlərinizi<br />asanlaşdırın.</h2><p>Hazır formanı seçin, boş sahələri doldurun. AI müraciətinizi düzgün struktura yönləndirsin.</p><div><button className="portal-welcome-primary" type="button" onClick={() => openComposer()}>Sənəd yarat <ArrowRight size={17} /></button><button className="portal-welcome-secondary" type="button" onClick={() => setBotOpen(true)}><Bot size={17} /> AI-dan soruş</button></div></div>
        <div className="portal-welcome-illustration" aria-hidden="true"><span className="portal-float-document back"><FileText size={38} /></span><span className="portal-float-document front"><FileCheck2 size={51} /><i><Check size={14} /></i></span><span className="portal-welcome-spark"><Sparkles size={20} /></span><div /><div /></div>
      </section>
      <div className="portal-metric-grid">
        <div><span className="portal-metric-icon blue"><FileText size={21} /></span><div><span>Aktiv müraciətlər</span><strong>{activeCount}</strong><small>İcra prosesində olanlar</small></div></div>
        <div><span className="portal-metric-icon green"><FileCheck2 size={21} /></span><div><span>İmzalanan sənədlər</span><strong>{signedCount}</strong><small>Endirməyə hazırdır</small></div></div>
        <div><span className="portal-metric-icon violet"><Clock3 size={21} /></span><div><span>Orta icra müddəti</span><strong>1–2<small> iş günü</small></strong><small>Sənədin növündən asılıdır</small></div></div>
        <div><span className="portal-metric-icon amber"><Files size={21} /></span><div><span>Ümumi müraciətlər</span><strong>{ownDocuments.length}</strong><small>Bütün sənəd tarixçəsi</small></div></div>
      </div>
      <section className="portal-quick-section"><div className="portal-section-heading"><div><h2>Tez başla</h2><p>Ən çox istifadə olunan sənəd formaları</p></div><button type="button" onClick={() => openComposer()}>Bütün formalar <ArrowRight size={14} /></button></div><div className="portal-quick-grid">{employeeTemplates.slice(0, 4).map(template => { const Icon = templateIcons[template.id]; return <button type="button" key={template.id} onClick={() => openComposer(template.id)}><span className={`portal-template-icon ${template.category === 'Arayışlar' ? 'blue' : template.category === 'Ərizələr' ? 'green' : 'amber'}`}><Icon size={23} /></span><strong>{template.shortTitle}</strong><span>{template.description}</span><small><Clock3 size={12} /> {template.duration}<ArrowRight size={14} /></small></button>; })}</div></section>
      <section className="portal-content-card"><div className="portal-section-heading"><div><h2>Son müraciətlər</h2><p>Sənədlərinizin cari icra vəziyyəti</p></div><button type="button" onClick={() => onSectionChange('requests')}>Bütün müraciətlər <ArrowRight size={14} /></button></div>{documentTable(ownDocuments.slice(0, 4), true)}</section>
    </>
  );

  const templateLibrary = () => (
    <div className="portal-template-library">
      <div className="portal-library-tools"><label className="portal-search"><Search size={17} /><input value={templateQuery} onChange={event => setTemplateQuery(event.target.value)} placeholder="Sənəd forması axtarın" aria-label="Sənəd formalarında axtarış" /></label><div>{['Hamısı', 'Arayışlar', 'Ərizələr', 'Daxili sənədlər'].map(item => <button type="button" key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div></div>
      <div className="portal-library-grid">{filteredTemplates.map(template => { const Icon = templateIcons[template.id]; return <button type="button" key={template.id} onClick={() => selectTemplate(template)}><div><span className={`portal-template-icon ${template.category === 'Arayışlar' ? 'blue' : template.category === 'Ərizələr' ? 'green' : 'amber'}`}><Icon size={24} /></span><span className="portal-template-category">{template.category}</span></div><h3>{template.title}</h3><p>{template.description}</p><div className="portal-template-destination"><Building2 size={13} /><span>{departmentName(template.departmentId)}</span></div><footer><span><Clock3 size={12} /> {template.duration}</span><span>Formanı doldur <ArrowRight size={14} /></span></footer></button>; })}</div>
      {!filteredTemplates.length && <div className="portal-empty-state"><Search size={32} /><h3>Forma tapılmadı</h3><p>Başqa açar söz və ya kateqoriya seçin.</p></div>}
      <div className="portal-ai-help-strip"><span><Bot size={22} /></span><div><strong>Hansı formanı seçməli olduğunuzu bilmirsiniz?</strong><p>Ehtiyacınızı yazın, AI sizə uyğun sənəd formasını və icraçı strukturu göstərsin.</p></div><button type="button" onClick={() => setBotOpen(true)}>AI köməkçini aç <ArrowRight size={15} /></button></div>
    </div>
  );

  const composer = () => {
    if (!selectedTemplate) return templateLibrary();
    const Icon = templateIcons[selectedTemplate.id];
    if (composerStage === 'success' && submitted) return (
      <section className="portal-request-success"><span className="portal-success-icon"><CircleCheckBig size={43} /></span><span className="portal-success-label">MÜRACİƏT UĞURLA GÖNDƏRİLDİ</span><h2>Sənədiniz icraya qəbul edildi</h2><p>Müraciət müvafiq struktura ötürüldü. İmzalandıqda sənədi “Göndərilən sənədlər” bölməsindən endirə bilərsiniz.</p><div className="portal-success-number"><span>Müraciət nömrəsi</span><strong>{submitted.id}</strong></div><div className="portal-success-info"><div><FileText size={21} /><span>Sənəd növü<strong>{submitted.subject}</strong></span></div><div><Building2 size={21} /><span>İcraçı struktur<strong>{departmentName(submitted.departmentId)}</strong></span></div><div><Clock3 size={21} /><span>Təxmini müddət<strong>{selectedTemplate.duration}</strong></span></div></div><div className="portal-success-timeline"><div className="done"><span><Check size={13} /></span><div><strong>Sənəd yaradıldı</strong><small>{formatFullDate(submitted.receivedAt)}</small></div></div><div className="done"><span><CheckCheck size={14} /></span><div><strong>Struktura göndərildi</strong><small>AI marşrutlaşdırması tamamlandı</small></div></div><div><span>3</span><div><strong>Rəhbərin təsdiqi</strong><small>İcra gözləyir</small></div></div></div><div className="portal-success-actions"><button className="portal-secondary-button" type="button" onClick={() => openComposer()}><Plus size={16} /> Yeni sənəd</button><button className="portal-primary-button" type="button" onClick={() => onSectionChange('requests')}>Göndərilən sənədlərə keç <ArrowRight size={16} /></button></div></section>
    );
    return (
      <section className="portal-composer-card">
        <div className="portal-composer-stepper"><button type="button" className="complete" onClick={() => { setComposerStage('choose'); setTemplateId(undefined); }}><span><Check size={13} /></span>Sənəd növü</button><i /><button type="button" className={composerStage === 'fill' ? 'active' : 'complete'} onClick={() => setComposerStage('fill')}><span>{composerStage === 'preview' ? <Check size={13} /> : 2}</span>Məlumatların doldurulması</button><i /><button type="button" className={composerStage === 'preview' ? 'active' : ''} disabled={composerStage !== 'preview'}><span>3</span>Təsdiq və göndər</button></div>
        <div className="portal-composer-selected"><span className="portal-template-icon blue"><Icon size={22} /></span><div><small>Seçilmiş forma</small><strong>{selectedTemplate.title}</strong></div><button type="button" onClick={() => { setComposerStage('choose'); setTemplateId(undefined); }}>Dəyişdir</button></div>
        {composerStage === 'fill' ? <div className="portal-composer-body"><div className="portal-composer-user"><div><span>{user.initials}</span><div><strong>{user.name}</strong><small>{user.title} · {departmentName(user.departmentId)}</small></div></div><span><Info size={14} /> Şəxsi məlumatlar profilinizdən götürülüb</span></div><div className="portal-form-heading"><h2>Məlumatları əllə doldurun</h2><p><b>*</b> ilə qeyd olunan sahələr mütləqdir.</p></div><div className="portal-manual-form">{selectedTemplate.fields.map(field => <label key={field.key} className={field.wide ? 'wide' : ''}><span>{field.label}{field.required && <b> *</b>}</span>{field.type === 'textarea' ? <textarea rows={4} value={values[field.key] || ''} placeholder={field.placeholder} onChange={event => setValues(previous => ({ ...previous, [field.key]: event.target.value }))} /> : field.type === 'select' ? <select value={values[field.key] || ''} onChange={event => setValues(previous => ({ ...previous, [field.key]: event.target.value }))}><option value="">Seçin</option>{field.options?.map(option => <option key={option}>{option}</option>)}</select> : <input type={field.type || 'text'} min={field.type === 'number' ? 1 : undefined} value={values[field.key] || ''} placeholder={field.placeholder} onChange={event => setValues(previous => ({ ...previous, [field.key]: event.target.value }))} />}</label>)}</div>{invalidDates && <div className="portal-form-error" role="alert">Bitmə tarixi başlanma tarixindən əvvəl ola bilməz.</div>}<div className="portal-composer-route"><span><Building2 size={22} /></span><div><small><Sparkles size={12} /> AI tərəfindən müəyyən edilən icraçı</small><strong>{departmentName(selectedTemplate.departmentId)}</strong><p>Sənədin növünə və məzmununa uyğun struktur · 96% etibar</p></div><span><Clock3 size={13} /> {selectedTemplate.duration}</span></div><div className="portal-composer-actions"><button className="portal-secondary-button" type="button" onClick={() => { setTemplateId(undefined); setComposerStage('choose'); }}><ArrowLeft size={16} /> Geri</button><button className="portal-primary-button" type="button" disabled={!requiredComplete || invalidDates} onClick={() => setComposerStage('preview')}>Önizləmə və təsdiq <ArrowRight size={16} /></button></div></div> : <div className="portal-composer-body"><div className="portal-form-heading"><h2>Sənədi yoxlayın və göndərin</h2><p>Daxil etdiyiniz məlumatlar sənədin son mətnində göstərilir.</p></div><div className="portal-composer-preview"><div><span><FileText size={16} /> Sənəd önizləməsi</span><span>{selectedTemplate.title}</span></div><pre>{createEmployeeDocumentText(selectedTemplate, values, user)}</pre></div><div className="portal-composer-route"><span><Building2 size={22} /></span><div><small><Sparkles size={12} /> Göndəriləcək struktur</small><strong>{departmentName(selectedTemplate.departmentId)}</strong><p>Göndərildikdən sonra struktur rəhbərinin icra növbəsinə düşəcək</p></div></div><label className="portal-composer-consent"><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} /><span>{accepted && <Check size={13} />}</span><p>Daxil etdiyim məlumatların doğru olduğunu və sənədin göstərilən struktura göndərilməsini təsdiq edirəm.</p></label>{submitError && <div className="portal-form-error" role="alert">{submitError}</div>}<div className="portal-composer-actions"><button className="portal-secondary-button" type="button" onClick={() => setComposerStage('fill')}><ArrowLeft size={16} /> Redaktə et</button><button className="portal-primary-button" type="button" disabled={!accepted || submitting} onClick={submitRequest}><Send size={16} /> {submitting ? 'Göndərilir...' : 'Sənədi göndər'}</button></div></div>}
      </section>
    );
  };

  const history = () => (
    <>
      <div className="portal-page-title"><div><span className="portal-breadcrumb">Əməkdaş paneli <ChevronRight size={12} /> Göndərilən sənədlər</span><h1>Göndərilən sənədlər</h1><p>Göndərdiyiniz sənədlərin icra statusunu və imzalı nüsxələrini buradan izləyin.</p></div><button className="portal-primary-button" type="button" onClick={() => openComposer()}><Plus size={17} /> Yeni sənəd</button></div>
      <section className="portal-content-card portal-history-card"><div className="portal-history-tools"><label className="portal-search"><Search size={17} /><input value={historyQuery} onChange={event => setHistoryQuery(event.target.value)} placeholder="Müraciət nömrəsi və ya sənəd axtarın" aria-label="Müraciətlərdə axtarış" /></label><div>{([['all', 'Hamısı'], ['pending', 'İcra olunur'], ['signed', 'Viza / imza'], ['returned', 'Geri qaytarılıb'], ['rejected', 'İmtina edilib']] as const).map(([id, label]) => <button type="button" key={id} className={historyFilter === id ? 'active' : ''} onClick={() => setHistoryFilter(id)}>{label}<span>{id === 'all' ? ownDocuments.length : ownDocuments.filter(document => document.status === id).length}</span></button>)}</div></div>{documentTable(filteredHistory)}</section>
    </>
  );

  return (
    <>
      {section === 'dashboard' ? dashboard() : section === 'requests' ? history() : <><div className="portal-page-title"><div><span className="portal-breadcrumb">Sənəd mübadiləsi <ChevronRight size={12} /> {composerStage === 'choose' ? 'Forma seçimi' : selectedTemplate?.title}</span><h1>Sənəd mübadiləsi</h1><p>Ehtiyacınıza uyğun formanı seçin, məlumatları əllə doldurun və rəhbərliyə göndərin.</p></div>{composerStage !== 'choose' && composerStage !== 'success' && <button className="portal-secondary-button" type="button" onClick={() => openComposer()}><Files size={16} /> Bütün formalar</button>}</div>{composer()}</>}
      {section !== 'exchange' && <button className="portal-employee-fab" type="button" onClick={() => setBotOpen(true)} aria-label="AI sənəd köməkçisini aç"><MessageCircleMore size={22} /><Sparkles size={11} /></button>}
      {botOpen && <><button className="portal-chat-overlay" type="button" aria-label="AI köməkçini bağla" onClick={() => setBotOpen(false)} /><aside className="portal-employee-chat" role="dialog" aria-modal="true" aria-label="AI sənəd köməkçisi"><header><span><Bot size={22} /><i /></span><div><strong>BDU Sənəd AI <Sparkles size={13} /></strong><small><i /> Onlayn · dərhal cavab verir</small></div><button type="button" aria-label="AI köməkçini bağla" onClick={() => setBotOpen(false)}><X size={20} /></button></header><div className="portal-chat-messages">{messages.map(message => <div key={message.id} className={`portal-chat-message ${message.sender}`}>{message.sender === 'assistant' && <span><Bot size={14} /></span>}<div><p>{message.text}</p>{message.templateId && <button type="button" onClick={() => openComposer(message.templateId)}><FileText size={15} /><span><strong>{getTemplate(message.templateId)?.title}</strong><small>{departmentName(getTemplate(message.templateId)?.departmentId || 'documents')}</small></span><ArrowRight size={15} /></button>}</div></div>)}{chatBusy && <div className="portal-chat-message assistant"><span><Bot size={14} /></span><div className="portal-chat-typing"><i /><i /><i /></div></div>}<div ref={chatEndRef} /></div><div className="portal-chat-quick"><button type="button" onClick={() => sendMessage('Bank üçün iş yerindən arayış lazımdır')}>İş yerindən arayış</button><button type="button" onClick={() => sendMessage('İllik məzuniyyət üçün ərizə yazmalıyam')}>Məzuniyyət ərizəsi</button></div><form onSubmit={event => { event.preventDefault(); sendMessage(); }}><textarea rows={1} value={chatInput} onChange={event => setChatInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} placeholder="Ehtiyacınızı buraya yazın..." aria-label="AI köməkçiyə mesaj" /><button type="submit" aria-label="Mesajı göndər" disabled={!chatInput.trim() || chatBusy}><Send size={17} /></button></form><footer><Info size={11} /> AI cavabını yoxlayın, formanı özünüz təsdiqləyin</footer></aside></>}
    </>
  );
}
