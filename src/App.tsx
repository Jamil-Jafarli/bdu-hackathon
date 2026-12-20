import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Bot,
  Building2,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleCheckBig,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  FileCheck2,
  FileSignature,
  FileText,
  Files,
  GraduationCap,
  HelpCircle,
  Inbox,
  Info,
  LogOut,
  Menu,
  MessageCircleMore,
  MoreHorizontal,
  PanelLeftClose,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import {
  createDocumentText,
  documentConfigs,
  downloadDocument,
  emptyForm,
  getAssistantReply,
  initialRequests,
  type DocumentKind,
  type RequestForm,
  type StudentRequest,
} from './documents';
import ApplicationForm from './ApplicationForm';
import IncomingLetters from './IncomingLetters';
import {
  getApplicationTemplate,
  type ApplicationTemplateId,
  type ApplicationValues,
} from './applicationTemplates';
import {
  automaticApplicationValues,
  currentDateInputValue,
  studentProfile,
} from './studentProfile';

type Section = 'documents' | 'incoming' | 'education' | 'exams' | 'reports';
type ChatMessage = {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  kind?: DocumentKind;
  purpose?: string;
  templateId?: ApplicationTemplateId;
};

const documentIcons = {
  transcript: GraduationCap,
  certificate: FileCheck2,
  application: FileSignature,
};

const firstAssistantMessage: ChatMessage = {
  id: 'welcome',
  sender: 'assistant',
  text: 'Salam, Tahir! Mən sənəd seçimində sənə kömək edəcəyəm. Ehtiyacını yaz — uyğun sənəd növünü, göndəriləcəyi strukturu və hazır şablonu sənə verim.',
};

const fictionalSections = {
  education: {
    title: 'Tədris',
    description: '2026/2027-ci tədris ili, payız semestri',
    icon: BookOpen,
    items: ['Rəqəmsal kriminalistikanın əsasları', 'Əməliyyatlar tədqiqi və oyunlar nəzəriyyəsi', 'Təhlükəsiz proqramlaşdırma'],
  },
  exams: {
    title: 'İmtahan',
    description: 'Yaxınlaşan imtahanların cədvəli',
    icon: ClipboardList,
    items: ['Rəqəmsal kriminalistikanın əsasları — 12 yanvar, 10:00', 'İdarəetmə sistemləri — 16 yanvar, 13:00', 'Təhlükəsiz proqramlaşdırma — 20 yanvar, 09:30'],
  },
  reports: {
    title: 'Hesabatlar',
    description: 'Tələbənin akademik hesabatları',
    icon: Files,
    items: ['Payız semestri üzrə akademik hesabat', 'Kredit və davamiyyət hesabatı', 'İllik fəaliyyət hesabatı'],
  },
};

function loadRequests(): StudentRequest[] {
  try {
    const saved = localStorage.getItem('bdu-document-requests');
    return saved ? JSON.parse(saved) as StudentRequest[] : initialRequests;
  } catch {
    return initialRequests;
  }
}

function requestTitle(request: StudentRequest) {
  if (request.kind === 'application') {
    return getApplicationTemplate(request.templateId)?.title || 'Ərizə';
  }
  return documentConfigs[request.kind].title;
}

function App() {
  const [activeSection, setActiveSection] = useState<Section>('documents');
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [selectedKind, setSelectedKind] = useState<DocumentKind | null>(null);
  const [form, setForm] = useState<RequestForm>({ ...emptyForm });
  const [selectedTemplateId, setSelectedTemplateId] = useState<ApplicationTemplateId>();
  const [applicationValues, setApplicationValues] = useState<ApplicationValues>({});
  const [step, setStep] = useState(1);
  const [accepted, setAccepted] = useState(false);
  const [submitted, setSubmitted] = useState<StudentRequest | null>(null);
  const [requests, setRequests] = useState<StudentRequest[]>(loadRequests);
  const [detailsRequest, setDetailsRequest] = useState<StudentRequest | null>(null);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([firstAssistantMessage]);
  const [chatInput, setChatInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCompact, setSidebarCompact] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [toast, setToast] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    localStorage.setItem('bdu-document-requests', JSON.stringify(requests));
  }, [requests]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, typing]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const currentConfig = selectedKind ? documentConfigs[selectedKind] : null;

  const updateForm = <K extends keyof RequestForm>(key: K, value: RequestForm[K]) => {
    setForm(previous => ({ ...previous, [key]: value }));
  };

  const selectKind = (kind: DocumentKind) => {
    setSelectedKind(kind);
    setForm(previous => ({
      ...previous,
      purpose: kind === 'application' ? '' : documentConfigs[kind].purposes[0],
      note: '',
    }));
    setSelectedTemplateId(undefined);
    setApplicationValues({});
    setAccepted(false);
  };

  const selectApplicationTemplate = (id: ApplicationTemplateId) => {
    setSelectedTemplateId(id);
    setApplicationValues(automaticApplicationValues());
    setForm(previous => ({ ...previous, purpose: getApplicationTemplate(id)?.title || 'Ərizə' }));
    setAccepted(false);
  };

  const resetRequest = () => {
    setSelectedKind(null);
    setForm({ ...emptyForm });
    setSelectedTemplateId(undefined);
    setApplicationValues({});
    setStep(1);
    setAccepted(false);
    setSubmitted(null);
    setActiveTab('new');
    setActiveSection('documents');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDocuments = (tab: 'new' | 'history' = 'new') => {
    setActiveSection('documents');
    setActiveTab(tab);
    setSubmitted(null);
    setSidebarOpen(false);
  };

  const focusAssistant = () => {
    setMobileChatOpen(true);
    window.setTimeout(() => chatInputRef.current?.focus(), 100);
  };

  const sendMessage = (preset?: string) => {
    const value = (preset ?? chatInput).trim();
    if (!value || typing) return;
    setMessages(previous => [...previous, {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: value,
    }]);
    setChatInput('');
    setTyping(true);
    window.setTimeout(() => {
      const reply = getAssistantReply(value);
      setMessages(previous => [...previous, {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: reply.text,
        kind: reply.kind,
        purpose: reply.purpose,
        templateId: reply.templateId,
      }]);
      setTyping(false);
    }, 750);
  };

  const applySuggestion = (message: ChatMessage) => {
    if (!message.kind) return;
    const kind = message.kind;
    const applicationTemplate = kind === 'application'
      ? getApplicationTemplate(message.templateId || 'general')
      : undefined;
    setSelectedKind(kind);
    setSelectedTemplateId(applicationTemplate?.id);
    setApplicationValues(applicationTemplate ? automaticApplicationValues() : {});
    setForm({
      ...emptyForm,
      purpose: message.purpose || documentConfigs[kind].purposes[0],
    });
    setStep(2);
    setSubmitted(null);
    setActiveTab('new');
    setActiveSection('documents');
    setMobileChatOpen(false);
    setToast(applicationTemplate
      ? `${applicationTemplate.title} açıldı — boş sahələri əllə doldurun`
      : `${documentConfigs[kind].title} seçildi və məlumatlar forma əlavə edildi`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitRequest = () => {
    const customPurposeMissing = selectedKind !== 'application' && form.purpose === 'Digər' && !form.purposeDetails?.trim();
    if (!selectedKind || !accepted || customPurposeMissing) return;
    const config = documentConfigs[selectedKind];
    const applicationTemplate = selectedKind === 'application'
      ? getApplicationTemplate(selectedTemplateId)
      : undefined;
    const year = new Date().getFullYear();
    const sequence = 143 + Math.max(0, requests.length - initialRequests.length);
    const request: StudentRequest = {
      id: `BDU-${year}-${String(sequence).padStart(4, '0')}`,
      kind: selectedKind,
      createdAt: new Intl.DateTimeFormat('az-AZ').format(new Date()),
      status: 'Göndərildi',
      destination: applicationTemplate?.destination || config.destination,
      form: { ...form },
      templateId: applicationTemplate?.id,
      applicationValues: applicationTemplate ? { ...applicationValues, ...automaticApplicationValues() } : undefined,
    };
    setRequests(previous => [request, ...previous]);
    setSubmitted(request);
    setAccepted(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredRequests = requests.filter(request => {
    const normalized = query.toLocaleLowerCase('az-AZ');
    return request.id.toLocaleLowerCase('az-AZ').includes(normalized)
      || requestTitle(request).toLocaleLowerCase('az-AZ').includes(normalized)
      || request.destination.toLocaleLowerCase('az-AZ').includes(normalized);
  });

  const renderStepper = () => (
    <div className="stepper" aria-label="Sənəd tələbinin addımları">
      {([
        [1, 'Sənəd növü'],
        [2, 'Tələb məlumatları'],
        [3, 'Təsdiq və göndər'],
      ] as [number, string][]).map(([number, label], index) => (
        <div className="stepper-item" key={number}>
          <button
            type="button"
            className={`step ${step === number ? 'active' : ''} ${step > number ? 'complete' : ''}`}
            onClick={() => Number(number) < step && setStep(Number(number))}
            disabled={Number(number) > step}
            aria-current={step === number ? 'step' : undefined}
          >
            <span className="step-number">{step > number ? <Check size={15} strokeWidth={3} /> : number}</span>
            <span>{label}</span>
          </button>
          {index < 2 && <span className={`step-line ${step > Number(number) ? 'complete' : ''}`} />}
        </div>
      ))}
    </div>
  );

  const renderTypeStep = () => (
    <div className="step-content">
      <div className="section-heading">
        <h2>Hansı sənəd lazımdır?</h2>
        <p>Sənəd növünü seçin, yönləndirməni sistem avtomatik edəcək.</p>
      </div>
      <div className="document-types">
        {(Object.keys(documentConfigs) as DocumentKind[]).map(kind => {
          const config = documentConfigs[kind];
          const Icon = documentIcons[kind];
          const selected = selectedKind === kind;
          return (
            <button
              type="button"
              className={`document-type ${selected ? 'selected' : ''}`}
              key={kind}
              onClick={() => selectKind(kind)}
              aria-pressed={selected}
            >
              <span className={`document-icon ${kind}`}><Icon size={25} strokeWidth={1.7} /></span>
              {selected && <span className="selected-check"><Check size={13} strokeWidth={3} /></span>}
              <span className="document-type-copy">
                <strong>{config.title}</strong>
                <span>{config.description}</span>
              </span>
              <span className="document-meta"><Clock3 size={13} /> {config.meta}</span>
            </button>
          );
        })}
      </div>
      <div className="smart-tip">
        <span className="smart-tip-icon"><Sparkles size={21} /></span>
        <div>
          <strong>Hansı sənədin lazım olduğunu bilmirsiniz?</strong>
          <p>Ehtiyacınızı AI köməkçiyə yazın. O, sənəd növünü və qurumu sizin üçün müəyyən edəcək.</p>
        </div>
        <button type="button" onClick={focusAssistant}>AI-dan soruşun <ArrowRight size={16} /></button>
      </div>
      <div className="step-actions end">
        <button className="button primary" type="button" disabled={!selectedKind} onClick={() => setStep(2)}>
          Davam et <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );

  const renderApplicationDetails = () => {
    if (!currentConfig) return null;
    const template = getApplicationTemplate(selectedTemplateId);
    const incomplete = !template || template.fields.some(field => field.required && !applicationValues[field.key]?.trim());
    return (
      <div className="step-content application-step-content">
        <div className="selected-document-bar">
          <span className="document-icon application"><FileSignature size={22} /></span>
          <div><span>Seçilmiş sənəd</span><strong>{currentConfig.title}</strong></div>
          <button type="button" onClick={() => setStep(1)}>Dəyişdir</button>
        </div>
        <ApplicationForm
          selectedTemplateId={selectedTemplateId}
          values={applicationValues}
          onSelect={selectApplicationTemplate}
          onChange={(key, value) => setApplicationValues(previous => ({ ...previous, [key]: value }))}
          onDownloadBlank={id => downloadDocument('application', form, id, { applicationDate: currentDateInputValue() })}
        />
        <div className="step-actions">
          <button className="button secondary" type="button" onClick={() => setStep(1)}><ArrowLeft size={17} /> Geri</button>
          <button className="button primary" type="button" disabled={incomplete} onClick={() => setStep(3)}>
            Önizləmə və təsdiq <ArrowRight size={17} />
          </button>
        </div>
      </div>
    );
  };

  const renderDetailsStep = () => {
    if (!currentConfig || !selectedKind) return null;
    if (selectedKind === 'application') return renderApplicationDetails();
    const SelectedIcon = documentIcons[selectedKind];
    return (
      <div className="step-content">
        <div className="selected-document-bar">
          <span className={`document-icon ${selectedKind}`}><SelectedIcon size={22} /></span>
          <div><span>Seçilmiş sənəd</span><strong>{currentConfig.title}</strong></div>
          <button type="button" onClick={() => setStep(1)}>Dəyişdir</button>
        </div>
        <div className="section-heading compact">
          <h2>Tələb məlumatları</h2>
          <p>Sənədin düzgün tərtib olunması üçün məlumatları tamamlayın.</p>
        </div>
        <div className="form-grid">
          <label className="field full">
            <span>Təqdim olunma məqsədi <b>*</b></span>
            <span className="select-wrap">
              <select value={form.purpose} onChange={event => setForm(previous => ({ ...previous, purpose: event.target.value, purposeDetails: event.target.value === 'Digər' ? previous.purposeDetails : '' }))}>
                {currentConfig.purposes.map(purpose => <option key={purpose}>{purpose}</option>)}
              </select>
              <ChevronDown size={16} />
            </span>
          </label>
          {form.purpose === 'Digər' && (
            <label className="field full">
              <span>Təqdim olunma məqsədini ətraflı yazın <b>*</b></span>
              <textarea
                rows={4}
                value={form.purposeDetails || ''}
                onChange={event => updateForm('purposeDetails', event.target.value)}
                placeholder="Arayışı nə üçün və harada istifadə edəcəyinizi yazın..."
                required
              />
              <small>Bu mətn arayışın “Təqdim olunma məqsədi” hissəsində göstəriləcək.</small>
            </label>
          )}
          {(selectedKind === 'certificate' || selectedKind === 'transcript') && (
            <label className="field full">
              <span>Təqdim olunacaq qurum <small>(könüllü)</small></span>
              <input
                value={form.recipient}
                onChange={event => updateForm('recipient', event.target.value)}
                placeholder="Məsələn, Azintech MMC"
              />
            </label>
          )}
          <label className="field">
            <span>Sənədin dili</span>
            <span className="select-wrap">
              <select value={form.language} onChange={event => updateForm('language', event.target.value as RequestForm['language'])}>
                <option>Azərbaycan dili</option>
                <option>İngilis dili</option>
              </select>
              <ChevronDown size={16} />
            </span>
          </label>
          <label className="field">
            <span>Təqdimat forması</span>
            <span className="select-wrap">
              <select value={form.format} onChange={event => updateForm('format', event.target.value as RequestForm['format'])}>
                <option>Elektron (PDF)</option>
                <option>Çap sənəd</option>
              </select>
              <ChevronDown size={16} />
            </span>
          </label>
          <label className="field">
            <span>Nüsxələrin sayı</span>
            <input
              type="number"
              min="1"
              max="5"
              value={form.copies}
              onChange={event => updateForm('copies', Math.min(5, Math.max(1, Number(event.target.value))))}
            />
          </label>
          <label className="field">
            <span>Əlavə qeyd <small>(könüllü)</small></span>
            <input
              value={form.note}
              onChange={event => updateForm('note', event.target.value)}
              placeholder="Qeyd əlavə edə bilərsiniz"
            />
          </label>
        </div>
        <div className="route-card">
          <div className="route-card-icon"><Building2 size={24} /></div>
          <div className="route-card-copy">
            <span className="eyebrow"><Sparkles size={13} /> AI tərəfindən müəyyən edilib</span>
            <strong>{currentConfig.destination}</strong>
            <p>{currentConfig.destinationDetail}</p>
          </div>
          <span className="route-duration"><Clock3 size={14} /> {currentConfig.duration}</span>
        </div>
        <div className="step-actions">
          <button className="button secondary" type="button" onClick={() => setStep(1)}><ArrowLeft size={17} /> Geri</button>
          <button className="button primary" type="button" disabled={!form.purpose || (form.purpose === 'Digər' && !form.purposeDetails?.trim())} onClick={() => setStep(3)}>
            Önizləmə və təsdiq <ArrowRight size={17} />
          </button>
        </div>
      </div>
    );
  };

  const renderConfirmStep = () => {
    if (!currentConfig || !selectedKind) return null;
    const applicationTemplate = selectedKind === 'application'
      ? getApplicationTemplate(selectedTemplateId)
      : undefined;
    const destination = applicationTemplate?.destination || currentConfig.destination;
    return (
      <div className="step-content">
        <div className="section-heading compact">
          <h2>Sənədi yoxlayın və göndərin</h2>
          <p>Tələb göndərildikdən sonra müvafiq strukturun icra panelinə ötürüləcək.</p>
        </div>
        <div className="confirmation-grid">
          <div className="review-card">
            <div className="review-card-title"><ClipboardList size={19} /> Tələb xülasəsi</div>
            <dl>
              <div><dt>Sənəd növü</dt><dd>{currentConfig.title}</dd></div>
              <div><dt>Göndəriləcək struktur</dt><dd>{destination}</dd></div>
              <div><dt>{applicationTemplate ? 'Ərizə forması' : 'Məqsəd'}</dt><dd>{applicationTemplate?.title || (form.purpose === 'Digər' ? form.purposeDetails : form.purpose)}</dd></div>
              {form.recipient && <div><dt>Təqdim olunacaq qurum</dt><dd>{form.recipient}</dd></div>}
              <div><dt>Dil və format</dt><dd>{form.language} · {form.format}</dd></div>
              <div><dt>Nüsxə sayı</dt><dd>{form.copies}</dd></div>
              <div><dt>Təxmini müddət</dt><dd>{currentConfig.duration}</dd></div>
            </dl>
            <button className="text-button" type="button" onClick={() => setStep(2)}>Məlumatları redaktə et</button>
          </div>
          <div className="document-preview">
            <div className="preview-toolbar">
              <span><FileText size={17} /> Sənəd şablonu</span>
              <button type="button" onClick={() => downloadDocument(selectedKind, form, applicationTemplate?.id, applicationValues)}><Download size={15} /> Endir</button>
            </div>
            <div className="document-sheet">
              <div className="document-watermark"><img src="/assets/bdu-gold.svg" alt="BDU" /></div>
              <pre>{createDocumentText(selectedKind, form, applicationTemplate?.id, applicationValues)}</pre>
            </div>
          </div>
        </div>
        <label className={`confirmation-check ${accepted ? 'checked' : ''}`}>
          <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />
          <span className="custom-checkbox">{accepted && <Check size={13} strokeWidth={3} />}</span>
          <span>Daxil etdiyim məlumatların doğru olduğunu təsdiq edirəm və sənədin müvafiq struktura göndərilməsinə razılıq verirəm.</span>
        </label>
        <div className="step-actions">
          <button className="button secondary" type="button" onClick={() => setStep(2)}><ArrowLeft size={17} /> Geri</button>
          <button className="button primary send-request" type="button" disabled={!accepted} onClick={submitRequest}>
            <Send size={17} /> Tələbi göndər
          </button>
        </div>
      </div>
    );
  };

  const renderSuccess = () => {
    if (!submitted) return null;
    const config = documentConfigs[submitted.kind];
    return (
      <div className="success-card">
        <div className="success-icon"><CircleCheckBig size={38} /></div>
        <span className="success-eyebrow">Tələb uğurla yaradıldı</span>
        <h2>Sənədiniz müvafiq struktura göndərildi</h2>
        <p>Tələb <strong>{submitted.destination}</strong> tərəfindən icra olunacaq. Status dəyişikliyi barədə bildiriş alacaqsınız.</p>
        <div className="request-number"><span>Tələb nömrəsi</span><strong>{submitted.id}</strong><button type="button" title="Nömrəni köçür" onClick={() => { navigator.clipboard?.writeText(submitted.id); setToast('Tələb nömrəsi köçürüldü'); }}><Files size={16} /></button></div>
        <div className="success-details">
          <div><FileText size={20} /><span>Sənəd növü<strong>{requestTitle(submitted)}</strong></span></div>
          <div><Building2 size={20} /><span>İcraçı struktur<strong>{submitted.destination}</strong></span></div>
          <div><Clock3 size={20} /><span>Təxmini müddət<strong>{config.duration}</strong></span></div>
        </div>
        <div className="success-timeline">
          <div className="done"><span><Check size={13} /></span><div><strong>Tələb yaradıldı</strong><small>{submitted.createdAt}</small></div></div>
          <div className="done"><span><CheckCheck size={14} /></span><div><strong>Struktura göndərildi</strong><small>AI yönləndirməsi tamamlandı</small></div></div>
          <div><span>3</span><div><strong>İcra və təsdiq</strong><small>Gözlənilir</small></div></div>
        </div>
        <div className="success-actions">
          <button className="button secondary" type="button" onClick={resetRequest}><Plus size={17} /> Yeni tələb</button>
          <button className="button primary" type="button" onClick={() => { setSubmitted(null); setActiveTab('history'); }}>Göndərilən sənədlərə keç <ArrowRight size={17} /></button>
        </div>
      </div>
    );
  };

  const renderHistory = () => (
    <div className="history-card">
      <div className="history-toolbar">
        <div className="search-box"><Search size={18} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Tələb nömrəsi və ya sənəd axtarın" aria-label="Tələblər daxilində axtarış" /></div>
        <span className="history-count">{filteredRequests.length} tələb</span>
      </div>
      {filteredRequests.length > 0 ? (
        <div className="requests-table-wrap">
          <table className="requests-table">
            <thead><tr><th>Tələb / Sənəd</th><th>Tarix</th><th>Göndərilən struktur</th><th>Status</th><th><span className="sr-only">Əməliyyatlar</span></th></tr></thead>
            <tbody>
              {filteredRequests.map(request => {
                const Icon = documentIcons[request.kind];
                return (
                  <tr key={request.id}>
                    <td><div className="request-name"><span className={`document-icon ${request.kind}`}><Icon size={20} /></span><div><strong>{requestTitle(request)}</strong><span>{request.id}</span></div></div></td>
                    <td><CalendarDays size={15} /> {request.createdAt}</td>
                    <td>{request.destination}</td>
                    <td><span className={`status ${request.status === 'Hazırdır' ? 'ready' : request.status === 'Göndərildi' ? 'sent' : 'processing'}`}><i />{request.status}</span></td>
                    <td><div className="row-actions"><button type="button" title="Təfərrüatlara bax" onClick={() => setDetailsRequest(request)}><Eye size={17} /></button>{request.status === 'Hazırdır' && <button type="button" title="Sənədi endir" onClick={() => downloadDocument(request.kind, request.form, request.templateId, request.applicationValues)}><Download size={17} /></button>}<button type="button" title="Əlavə məlumat" onClick={() => setDetailsRequest(request)}><MoreHorizontal size={17} /></button></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state"><Inbox size={36} /><h3>Tələb tapılmadı</h3><p>Axtarış sorğunuzu dəyişərək yenidən cəhd edin.</p></div>
      )}
    </div>
  );

  const renderFictionalSection = () => {
    if (activeSection === 'documents' || activeSection === 'incoming') return null;
    const section = fictionalSections[activeSection];
    const Icon = section.icon;
    return (
      <>
        <div className="page-title-row">
          <div><div className="breadcrumbs">İstifadəçi paneli <ChevronRight size={13} /> {section.title}</div><h1>{section.title}</h1><p>{section.description}</p></div>
          <span className="demo-label">Demo məlumatları</span>
        </div>
        <div className="fictional-card">
          {section.items.map((item, index) => <div className="fictional-row" key={item}><span><Icon size={21} /></span><div><strong>{item}</strong><small>{activeSection === 'education' ? `${60 + index * 15} auditoriya saatı / ${5 + index} kredit` : activeSection === 'exams' ? 'BDU, əsas korpus' : `PDF · ${1.2 + index * 0.4} MB`}</small></div><ChevronRight size={18} /></div>)}
        </div>
      </>
    );
  };

  return (
    <div className={`app-shell ${sidebarCompact ? 'sidebar-compact' : ''}`}>
      {sidebarOpen && <button className="sidebar-overlay" aria-label="Menyunu bağla" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo"><img src="/assets/bdu-gold.svg" alt="Bakı Dövlət Universiteti" /></div>
        <button className="sidebar-collapse" type="button" title="Menyunu daralt" onClick={() => setSidebarCompact(previous => !previous)}><PanelLeftClose size={20} /></button>
        <div className="student-card">
          <div className="student-avatar">ƏT</div>
          <h2>{studentProfile.fullName}</h2>
          <dl>
            <div><dt>Təhsil səviyyəsi:</dt><dd>{studentProfile.educationLevel}</dd></div>
            <div><dt>Qəbul ili:</dt><dd>{studentProfile.admissionYear}</dd></div>
            <div><dt>Fakültə:</dt><dd>{studentProfile.faculty}</dd></div>
            <div><dt>İxtisas:</dt><dd>{studentProfile.specialty}</dd></div>
          </dl>
        </div>
        <nav className="main-nav" aria-label="Əsas menyu">
          <span className="nav-caption">İstifadəçi paneli</span>
          <button type="button" className={activeSection === 'education' ? 'active' : ''} onClick={() => { setActiveSection('education'); setSidebarOpen(false); }}><GraduationCap size={21} /><span>Tədris</span><ChevronDown size={16} /></button>
          <button type="button" className={activeSection === 'exams' ? 'active' : ''} onClick={() => { setActiveSection('exams'); setSidebarOpen(false); }}><ClipboardList size={21} /><span>İmtahan</span></button>
          <button type="button" className={activeSection === 'reports' ? 'active' : ''} onClick={() => { setActiveSection('reports'); setSidebarOpen(false); }}><Files size={21} /><span>Hesabatlar</span></button>
          <span className="nav-divider" />
          <span className="nav-caption second">Sənəd dövriyyəsi</span>
          <button type="button" className={`document-nav ${activeSection === 'documents' && activeTab === 'new' ? 'active' : ''}`} onClick={() => openDocuments()}><FileText size={21} /><span>Sənəd tələbi</span><span className="new-badge">AI</span></button>
          <button type="button" className={`document-nav ${activeSection === 'documents' && activeTab === 'history' ? 'active' : ''}`} onClick={() => openDocuments('history')}><Files size={21} /><span>Göndərilən sənədlər</span><span className="nav-count">{requests.length}</span></button>
          <button type="button" className={`document-nav ${activeSection === 'incoming' ? 'active' : ''}`} onClick={() => { setActiveSection('incoming'); setSidebarOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Inbox size={21} /><span>Gələn məktublar</span><span className="new-badge">AI</span></button>
        </nav>
        <div className="sidebar-help"><span><HelpCircle size={19} /></span><div><strong>Köməyə ehtiyacınız var?</strong><button type="button" onClick={() => { openDocuments(); focusAssistant(); }}>AI köməkçiyə yazın <ArrowRight size={13} /></button></div></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title"><button className="mobile-menu" type="button" aria-label="Menyunu aç" onClick={() => setSidebarOpen(true)}><Menu size={22} /></button><span>SEMS <span>– Tədrisin və Elmi fəaliyyətin idarə olunması sistemi</span></span><a className="portal-switch" href="/portal"><Building2 size={14} /> Korporativ portal <ArrowRight size={13} /></a></div>
          <div className="topbar-actions">
            <div className="popover-wrap">
              <button className="language-button" type="button" onClick={() => { setLanguageOpen(previous => !previous); setNotificationsOpen(false); setProfileOpen(false); }}>Az <ChevronDown size={14} /></button>
              {languageOpen && <div className="popover language-popover"><button className="selected" type="button" onClick={() => setLanguageOpen(false)}>Azərbaycan dili <Check size={15} /></button><button type="button" onClick={() => { setLanguageOpen(false); setToast('Demo versiyada interfeys dili Azərbaycan dilidir'); }}>English</button></div>}
            </div>
            <div className="popover-wrap">
              <button className={`topbar-icon ${notificationsOpen ? 'active' : ''}`} type="button" aria-label="Bildirişlər" onClick={() => { setNotificationsOpen(previous => !previous); setProfileOpen(false); setLanguageOpen(false); }}><Bell size={21} /><i className="notification-dot" /></button>
              {notificationsOpen && <div className="popover notifications-popover"><div className="popover-title">Bildirişlər <span>2 yeni</span></div><div className="notification-item unread"><span><FileCheck2 size={18} /></span><div><strong>Arayışınız hazırdır</strong><p>BDU-2026-0142 nömrəli sənədi endirə bilərsiniz.</p><small>18 dekabr, 10:24</small></div></div><div className="notification-item unread"><span><Building2 size={18} /></span><div><strong>Transkript icradadır</strong><p>Tələb Tədris Departamentinə göndərildi.</p><small>12 dekabr, 14:10</small></div></div></div>}
            </div>
            <div className="popover-wrap">
              <button className={`topbar-icon ${profileOpen ? 'active' : ''}`} type="button" aria-label="İstifadəçi menyusu" onClick={() => { setProfileOpen(previous => !previous); setNotificationsOpen(false); setLanguageOpen(false); }}><UserRound size={21} /></button>
              {profileOpen && <div className="popover profile-popover"><div className="profile-summary"><span>ƏT</span><div><strong>Əliyev Tahir</strong><small>Tələbə · 7EP49S9</small></div></div><button type="button" onClick={() => { setProfileOpen(false); setToast('Profil məlumatları demo rejimindədir'); }}><Settings size={17} /> Hesab parametrləri</button><button type="button" onClick={() => { setProfileOpen(false); setToast('Demo sessiyası aktiv saxlanıldı'); }}><LogOut size={17} /> Çıxış</button></div>}
            </div>
          </div>
        </header>

        <div className="content-area">
          {activeSection === 'documents' ? (
            <>
              <div className="page-title-row">
                <div><div className="breadcrumbs">İstifadəçi paneli <ChevronRight size={13} /> Sənəd tələbi</div><h1>Sənəd tələbi</h1><p>Sənədinizi tərtib edin, süni intellekt onu doğru struktura yönləndirsin.</p></div>
                {activeTab === 'history' && <button className="button primary new-request-top" type="button" onClick={resetRequest}><Plus size={17} /> Yeni tələb</button>}
              </div>
              <div className="document-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={activeTab === 'new'} className={activeTab === 'new' ? 'active' : ''} onClick={() => { setActiveTab('new'); setSubmitted(null); }}><Plus size={17} /> Yeni tələb</button>
                <button type="button" role="tab" aria-selected={activeTab === 'history'} className={activeTab === 'history' ? 'active' : ''} onClick={() => { setActiveTab('history'); setSubmitted(null); }}><Files size={17} /> Göndərilən sənədlər <span>{requests.length}</span></button>
              </div>
              {activeTab === 'history' ? renderHistory() : submitted ? renderSuccess() : (
                <div className="request-layout" id="request-workspace">
                  <section className="request-card">
                    {renderStepper()}
                    {step === 1 && renderTypeStep()}
                    {step === 2 && renderDetailsStep()}
                    {step === 3 && renderConfirmStep()}
                  </section>
                  {mobileChatOpen && <button className="chat-overlay" aria-label="AI köməkçini bağla" onClick={() => setMobileChatOpen(false)} />}
                  <aside className={`assistant-card ${mobileChatOpen ? 'mobile-open' : ''}`} aria-label="AI sənəd köməkçisi">
                    <div className="assistant-header">
                      <div className="assistant-avatar"><Bot size={23} /><span /></div>
                      <div><h2>BDU Sənəd AI <Sparkles size={14} /></h2><p><i /> Onlayn · dərhal cavab verir</p></div>
                      <button className="assistant-close" type="button" aria-label="AI köməkçini bağla" onClick={() => setMobileChatOpen(false)}><X size={19} /></button>
                    </div>
                    <div className="assistant-messages">
                      <div className="chat-day"><span>Bu gün</span></div>
                      {messages.map(message => (
                        <div className={`message ${message.sender}`} key={message.id}>
                          {message.sender === 'assistant' && <span className="message-bot"><Bot size={16} /></span>}
                          <div className="message-content">
                            <div className="message-bubble">{message.text}</div>
                            {message.kind && (
                              <div className="ai-result">
                                <div className="ai-result-heading"><span className={`document-icon ${message.kind}`}>{(() => { const Icon = documentIcons[message.kind!]; return <Icon size={18} />; })()}</span><div><span>{message.kind === 'application' ? 'Tövsiyə olunan hazır forma' : 'Tövsiyə olunan sənəd'}</span><strong>{getApplicationTemplate(message.templateId)?.title || documentConfigs[message.kind].title}</strong></div></div>
                                <div className="ai-route"><Building2 size={15} /><div><span>Göndəriləcək struktur</span><strong>{getApplicationTemplate(message.templateId)?.destination || documentConfigs[message.kind].destination}</strong></div></div>
                                <button className="apply-suggestion" type="button" onClick={() => applySuggestion(message)}>{message.kind === 'application' ? 'Formanı əllə doldur' : 'Forma əlavə et'} <ArrowRight size={14} /></button>
                                <details className="chat-template">
                                  <summary><FileText size={14} /> Hazır şablonu göstər <ChevronDown size={14} /></summary>
                                  <pre>{createDocumentText(message.kind, { ...form, purpose: message.purpose || form.purpose }, message.templateId, message.kind === 'application' ? automaticApplicationValues() : {})}</pre>
                                  <button type="button" onClick={() => downloadDocument(message.kind!, { ...form, purpose: message.purpose || form.purpose }, message.templateId, message.kind === 'application' ? automaticApplicationValues() : {})}><Download size={14} /> Word (DOCX) şablonunu endir</button>
                                </details>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                      {typing && <div className="message assistant"><span className="message-bot"><Bot size={16} /></span><div className="message-bubble typing-bubble"><i /><i /><i /></div></div>}
                      <div ref={chatEndRef} />
                    </div>
                    <div className="quick-prompts">
                      <button type="button" onClick={() => sendMessage('İş yeri üçün arayış lazımdır')}>İş yeri üçün arayış</button>
                      <button type="button" onClick={() => sendMessage('Magistratura üçün transkript lazımdır')}>Transkript lazımdır</button>
                      <button type="button" onClick={() => sendMessage('Akademik məzuniyyət üçün ərizə forması lazımdır')}>Ərizə formaları</button>
                    </div>
                    <form className="chat-form" onSubmit={event => { event.preventDefault(); sendMessage(); }}>
                      <textarea
                        ref={chatInputRef}
                        rows={1}
                        value={chatInput}
                        onChange={event => setChatInput(event.target.value)}
                        onKeyDown={event => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            sendMessage();
                          }
                        }}
                        placeholder="Ehtiyacınızı buraya yazın..."
                        aria-label="AI köməkçiyə mesaj"
                      />
                      <button type="submit" aria-label="Mesajı göndər" disabled={!chatInput.trim() || typing}><Send size={18} /></button>
                    </form>
                    <div className="assistant-footnote"><Info size={12} /> Cavabları yoxlayın və tələbi təsdiqləyin</div>
                  </aside>
                </div>
              )}
            </>
          ) : activeSection === 'incoming' ? <IncomingLetters onNotify={setToast} /> : renderFictionalSection()}
        </div>
      </main>

      {activeSection === 'documents' && activeTab === 'new' && !submitted && <button className="mobile-chat-fab" type="button" onClick={() => setMobileChatOpen(true)} aria-label="AI köməkçini aç"><MessageCircleMore size={22} /><Sparkles size={12} /></button>}

      {detailsRequest && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setDetailsRequest(null); }}>
          <section className="request-modal" role="dialog" aria-modal="true" aria-labelledby="request-modal-title">
            <button className="modal-close" type="button" aria-label="Bağla" onClick={() => setDetailsRequest(null)}><X size={20} /></button>
            <div className={`document-icon ${detailsRequest.kind}`}>{(() => { const Icon = documentIcons[detailsRequest.kind]; return <Icon size={25} />; })()}</div>
            <span className={`status ${detailsRequest.status === 'Hazırdır' ? 'ready' : detailsRequest.status === 'Göndərildi' ? 'sent' : 'processing'}`}><i />{detailsRequest.status}</span>
            <h2 id="request-modal-title">{requestTitle(detailsRequest)}</h2>
            <p className="modal-request-id">{detailsRequest.id}</p>
            <dl className="modal-details"><div><dt>Müraciət edən</dt><dd>{studentProfile.fullName}</dd></div><div><dt>Fakültə</dt><dd>{studentProfile.faculty}</dd></div><div><dt>Yaradılma tarixi</dt><dd>{detailsRequest.createdAt}</dd></div><div><dt>Göndərilən struktur</dt><dd>{detailsRequest.destination}</dd></div><div><dt>Məqsəd</dt><dd>{detailsRequest.form.purpose === 'Digər' ? detailsRequest.form.purposeDetails : detailsRequest.form.purpose}</dd></div><div><dt>Dil və format</dt><dd>{detailsRequest.form.language} · {detailsRequest.form.format}</dd></div></dl>
            <button className="button primary full-button" type="button" onClick={() => downloadDocument(detailsRequest.kind, detailsRequest.form, detailsRequest.templateId, detailsRequest.applicationValues)}><Download size={17} /> Sənəd şablonunu endir</button>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status"><CheckCheck size={18} /> {toast}</div>}
    </div>
  );
}

export default App;
