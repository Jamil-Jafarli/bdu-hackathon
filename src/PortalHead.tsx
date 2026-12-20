import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCheck,
  ChevronRight,
  CircleAlert,
  CircleCheckBig,
  CircleX,
  Clock3,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Gauge,
  Inbox,
  ListFilter,
  Paperclip,
  RefreshCw,
  Route,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  TimerReset,
  TrendingUp,
  Undo2,
  UsersRound,
  Zap,
} from 'lucide-react';
import {
  analyzePortalRoute,
  analyzePriority,
  departmentName,
  downloadPortalDocument,
  formatFullDate,
  formatPortalDate,
  portalDocumentStatusLabel,
  type PortalDocument,
  type PortalSection,
  type PortalUser,
  type PriorityLevel,
} from './portalData';

type Props = {
  user: PortalUser;
  documents: PortalDocument[];
  section: PortalSection;
  onSectionChange: (section: PortalSection) => void;
  onSelect: (id: string) => void;
  onNotify: (message: string) => void;
};

type Filter = 'all' | 'pending' | 'signed' | 'urgent' | 'wrong';

const priorityClass = (level: PriorityLevel) => level === 'Təcili' ? 'urgent' : level === 'Yüksək' ? 'high' : level === 'Orta' ? 'medium' : 'normal';
const deadlineNote = (deadline: string) => {
  const hours = (new Date(deadline).getTime() - Date.now()) / 3600000;
  if (hours < 0) return 'Müddəti keçib';
  if (hours < 24) return `${Math.max(1, Math.ceil(hours))} saat qalıb`;
  return `${Math.ceil(hours / 24)} gün qalıb`;
};

export default function PortalHead({ user, documents, section, onSectionChange, onSelect, onNotify }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<'priority' | 'deadline' | 'newest'>('priority');
  const [analyzing, setAnalyzing] = useState(false);
  const [lastAnalysisAt, setLastAnalysisAt] = useState(new Intl.DateTimeFormat('az-AZ', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
  const ownDocuments = useMemo(() => documents.filter(document => document.departmentId === user.departmentId), [documents, user.departmentId]);
  const pending = ownDocuments.filter(document => document.status === 'pending');
  const signed = ownDocuments.filter(document => document.status === 'signed');
  const wrong = pending.filter(document => !analyzePortalRoute(document).correct);
  const urgent = pending.filter(document => analyzePriority(document).score >= 70);
  const ranked = [...pending].sort((a, b) => analyzePriority(b).score - analyzePriority(a).score);
  const highest = ranked[0];
  const averageScore = pending.length ? Math.round(pending.reduce((sum, document) => sum + analyzePriority(document).score, 0) / pending.length) : 0;
  const todaySigned = signed.filter(document => document.signature && new Date(document.signature.signedAt).toDateString() === new Date().toDateString()).length;

  const reanalyze = () => {
    setAnalyzing(true);
    window.setTimeout(() => {
      setAnalyzing(false);
      setLastAnalysisAt(new Intl.DateTimeFormat('az-AZ', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
      onNotify(`${ownDocuments.length} sənəd AI ilə təhlil edildi və prioritet sırası yeniləndi`);
    }, 750);
  };

  const priorityBadge = (document: PortalDocument) => {
    const priority = analyzePriority(document);
    return <span className={`portal-priority-badge ${priorityClass(priority.level)}`}><i />{priority.level}</span>;
  };

  const status = (document: PortalDocument) => {
    if (document.status === 'signed') return <span className="portal-status signed"><CheckCheck size={13} /> {portalDocumentStatusLabel(document)}</span>;
    if (document.status === 'rejected') return <span className="portal-status rejected"><CircleX size={13} /> {portalDocumentStatusLabel(document)}</span>;
    if (document.status === 'returned') return <span className="portal-status returned"><Undo2 size={13} /> {portalDocumentStatusLabel(document)}</span>;
    return !analyzePortalRoute(document).correct ? <span className="portal-status redirect"><Route size={13} /> Yönləndirmə</span> : <span className="portal-status pending"><Clock3 size={13} /> İcra gözləyir</span>;
  };

  const dashboard = () => (
    <>
      <div className="portal-page-title"><div><span className="portal-breadcrumb">Rəhbər paneli <ChevronRight size={12} /> İş masası</span><h1>Xoş gəldiniz, {user.firstName} {user.honorific}</h1><p>{departmentName(user.departmentId)} üzrə sənəd icrasının gündəlik görünüşü.</p></div><button className="portal-secondary-button portal-analysis-button" type="button" onClick={reanalyze} disabled={analyzing}><RefreshCw size={16} className={analyzing ? 'spinning' : ''} /> {analyzing ? 'AI təhlil edir...' : 'AI ilə yenilə'}</button></div>
      <div className="portal-metric-grid portal-head-metrics">
        <div><span className="portal-metric-icon blue"><Inbox size={21} /></span><div><span>İcra gözləyən</span><strong>{pending.length}</strong><small>Ümumi icra növbəsi</small></div><span className="portal-metric-trend"><FileText size={12} /> Aktiv</span></div>
        <div><span className="portal-metric-icon red"><Zap size={21} /></span><div><span>Yüksək prioritet</span><strong>{urgent.length}</strong><small>Təcili və yüksək bal</small></div><span className="portal-metric-trend urgent"><TrendingUp size={12} /> Prioritet</span></div>
        <div><span className="portal-metric-icon amber"><Route size={21} /></span><div><span>Yönləndirmə</span><strong>{wrong.length}</strong><small>Başqa struktura aid</small></div></div>
        <div><span className="portal-metric-icon green"><FileCheck2 size={21} /></span><div><span>İmzalananlar</span><strong>{signed.length}</strong><small>{todaySigned} sənəd bu gün</small></div></div>
      </div>
      {highest ? <section className="portal-head-focus"><div className="portal-head-focus-main"><div className="portal-focus-label"><span><Sparkles size={15} /> AI GÜNDƏLİK İCRA PLANI</span><small>Son təhlil: {lastAnalysisAt}</small></div><h2>Günün prioriteti: <span>{highest.subject}</span></h2><p>{analyzePriority(highest).recommendedAction} Sənədin mahiyyəti və icra addımları AI xülasəsində hazırdır.</p><div className="portal-focus-meta"><span><Clock3 size={14} /> {formatPortalDate(highest.deadline)} · {deadlineNote(highest.deadline)}</span><span><Paperclip size={14} /> {highest.attachments.length} əlavə</span><span><UsersRound size={14} /> {highest.senderName}</span></div><button type="button" onClick={() => onSelect(highest.id)}>Sənədə və AI xülasəyə bax <ArrowRight size={16} /></button></div><div className={`portal-focus-score ${priorityClass(analyzePriority(highest).level)}`}><div className="portal-focus-score-ring" style={{ background: `conic-gradient(currentColor ${analyzePriority(highest).score}%, rgba(255,255,255,.12) 0)` }}><div><strong>{analyzePriority(highest).score}</strong><span>prioritet balı</span></div></div>{priorityBadge(highest)}<small>100 bal üzrə</small></div></section> : <section className="portal-empty-state"><CircleCheckBig size={34} /><h2>İcra növbəsi tamamlanıb</h2><p>Hazırda baxılacaq yeni sənəd yoxdur.</p></section>}
      <div className="portal-head-dashboard-grid">
        <section className="portal-content-card portal-priority-queue"><div className="portal-section-heading"><div><h2>Prioritet icra növbəsi <span className="portal-ai-mini"><Sparkles size={10} /> AI</span></h2><p>Ən yüksək baldan ən aşağıya doğru sıralanıb</p></div><button type="button" onClick={() => onSectionChange('incoming')}>Bütün sənədlər <ArrowRight size={14} /></button></div>{ranked.slice(0, 4).map((document, index) => <button className="portal-queue-item" type="button" key={document.id} onClick={() => onSelect(document.id)}><span className={`portal-queue-rank ${index === 0 ? 'top' : ''}`}>{String(index + 1).padStart(2, '0')}</span><span className="portal-queue-copy"><span>{priorityBadge(document)}<small>{document.id}</small></span><strong>{document.subject}</strong><small><Clock3 size={12} /> {deadlineNote(document.deadline)} <i /> {document.senderName}</small></span><span className="portal-queue-score"><strong>{analyzePriority(document).score}</strong><small>AI balı</small></span><ChevronRight size={17} /></button>)}{!ranked.length && <div className="portal-empty-inline"><CheckCheck size={20} /> Bütün sənədlər icra olunub.</div>}</section>
        <aside className="portal-execution-card"><div className="portal-section-heading"><div><h2>İcra vəziyyəti</h2><p>Struktur üzrə ümumi göstərici</p></div></div><div className="portal-execution-chart" role="img" aria-label={`${ownDocuments.length} sənəddən ${signed.length}-i imzalanıb`}><div style={{ background: `conic-gradient(#18836e ${ownDocuments.length ? signed.length / ownDocuments.length * 100 : 0}%, #e7efed 0)` }}><span><strong>{ownDocuments.length ? Math.round(signed.length / ownDocuments.length * 100) : 0}%</strong><small>icra faizi</small></span></div><div><span><i className="green" />İmzalanıb<strong>{signed.length}</strong></span><span><i className="blue" />İcra gözləyir<strong>{pending.length}</strong></span><span><i className="amber" />Yönləndirmə<strong>{wrong.length}</strong></span></div></div><div className="portal-execution-note"><Bot size={17} /><p>AI prioritet balını icra müddəti, sənədin əhəmiyyəti və mətnindəki təcililik göstəricilərinə əsasən hesablayır.</p></div><button type="button" onClick={() => onSectionChange('priorities')}><Gauge size={16} /> Prioritetlərin təhlili <ArrowRight size={14} /></button></aside>
      </div>
    </>
  );

  const listTitle = section === 'signed' ? 'İmzalanan sənədlər' : section === 'sent' ? 'Göndərilən sənədlər' : 'Gələn sənədlər';
  const listDescription = section === 'signed'
    ? 'Asan İmza ilə təsdiqlədiyiniz sənədlərin elektron arxivi.'
    : section === 'sent'
      ? 'Viza qoyulmuş, imtina edilmiş və düzəlişə qaytarılmış sənədlərin qərar arxivi.'
      : 'AI hər sənədin ünvanını yoxlayır, xülasə çıxarır və icra prioritetini müəyyən edir.';

  const filteredDocuments = ownDocuments.filter(document => {
    const priority = analyzePriority(document);
    const route = analyzePortalRoute(document);
    const matchesQuery = `${document.subject} ${document.senderName} ${document.id}`.toLocaleLowerCase('az-AZ').includes(query.toLocaleLowerCase('az-AZ'));
    const matchesFilter = section === 'sent' ? document.status !== 'pending' : section === 'signed' ? document.status === 'signed' : filter === 'all' || filter === document.status || (filter === 'urgent' && document.status === 'pending' && priority.score >= 70) || (filter === 'wrong' && document.status === 'pending' && !route.correct);
    return matchesQuery && matchesFilter;
  }).sort((a, b) => {
    if (section === 'sent') return (b.decision?.decidedAt || b.receivedAt).localeCompare(a.decision?.decidedAt || a.receivedAt);
    if (section === 'signed') return (b.signature?.signedAt || '').localeCompare(a.signature?.signedAt || '');
    if (a.status !== b.status) return a.status === 'pending' ? -1 : b.status === 'pending' ? 1 : 0;
    return sort === 'priority' ? analyzePriority(b).score - analyzePriority(a).score : sort === 'deadline' ? a.deadline.localeCompare(b.deadline) : b.receivedAt.localeCompare(a.receivedAt);
  });

  const documentList = () => (
    <>
      <div className="portal-page-title"><div><span className="portal-breadcrumb">Rəhbər paneli <ChevronRight size={12} /> {listTitle}</span><h1>{listTitle}</h1><p>{listDescription}</p></div><button className="portal-secondary-button portal-analysis-button" type="button" onClick={reanalyze} disabled={analyzing}><RefreshCw size={16} className={analyzing ? 'spinning' : ''} /> {analyzing ? 'Təhlil edilir...' : 'Hamısını AI ilə yoxla'}</button></div>
      <div className="portal-list-ai-note"><span><Bot size={20} /></span><div><strong>AI prioritet sıralaması aktivdir</strong><p>Siyahı sənədin daxil olma ardıcıllığı ilə deyil, icra əhəmiyyətinə görə düzülür. Balın tərkibini sənədə klikləyərək görə bilərsiniz.</p></div><small>Son təhlil: {lastAnalysisAt}</small></div>
      <section className="portal-content-card portal-head-list"><div className="portal-list-tools"><label className="portal-search"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Sənəd, göndərən və ya nömrə axtarın" aria-label="Gələn sənədlərdə axtarış" /></label><label className="portal-sort"><ListFilter size={16} /><select value={sort} onChange={event => setSort(event.target.value as typeof sort)} aria-label="Sənədlərin sıralanması"><option value="priority">AI prioritetinə görə</option><option value="deadline">Son icra tarixinə görə</option><option value="newest">Ən yeni sənədlər</option></select></label></div>{section === 'incoming' && <div className="portal-list-filters">{([['all', 'Hamısı', ownDocuments.length], ['pending', 'İcra gözləyir', pending.length], ['urgent', 'Yüksək prioritet', urgent.length], ['wrong', 'Yönləndirmə', wrong.length], ['signed', 'İmzalanıb', signed.length]] as [Filter, string, number][]).map(([id, label, count]) => <button type="button" className={filter === id ? 'active' : ''} key={id} onClick={() => setFilter(id)}>{label}<span>{count}</span></button>)}</div>}
        {filteredDocuments.length ? <div className="portal-table-scroll"><table className="portal-data-table portal-incoming-table"><thead><tr><th>Prioritet</th><th>Sənəd / Göndərən</th><th>Son icra tarixi</th><th>AI balı</th><th>Status</th><th aria-label="Əməliyyatlar" /></tr></thead><tbody>{filteredDocuments.map(document => { const priority = analyzePriority(document); return <tr key={document.id}><td>{priorityBadge(document)}</td><td><button className="portal-document-name" type="button" onClick={() => onSelect(document.id)}><span><FileText size={19} /></span><span><strong>{document.subject}</strong><small>{document.senderName}</small><i>{document.id} · {document.source}</i></span></button></td><td><span className={`portal-deadline ${new Date(document.deadline).getTime() < Date.now() && document.status === 'pending' ? 'overdue' : ''}`}><strong>{formatPortalDate(document.deadline, true)}</strong><small>{document.status === 'pending' ? deadlineNote(document.deadline) : portalDocumentStatusLabel(document)}</small></span></td><td><span className={`portal-table-score ${priorityClass(priority.level)}`}><strong>{priority.score}</strong><span><i style={{ width: `${priority.score}%` }} /></span></span></td><td>{status(document)}</td><td><div className="portal-row-actions"><button type="button" aria-label={`${document.id} sənədinə və AI xülasəyə bax`} title="Sənədə və AI xülasəyə bax" onClick={() => onSelect(document.id)}><Eye size={17} /></button>{document.status === 'signed' && <button type="button" title="İmzalı sənədi endir" aria-label={`${document.id} imzalı sənədini endir`} onClick={() => downloadPortalDocument(document)}><Download size={17} /></button>}</div></td></tr>; })}</tbody></table></div> : <div className="portal-empty-state"><Inbox size={34} /><h3>Sənəd tapılmadı</h3><p>Axtarışı və ya sənəd statusu filtrini dəyişin.</p></div>}
      </section>
    </>
  );

  const priorities = () => (
    <>
      <div className="portal-page-title"><div><span className="portal-breadcrumb">Rəhbər paneli <ChevronRight size={12} /> AI prioritetlər</span><h1>AI prioritetlərin təhlili</h1><p>Sənədlərin sıralanma məntiqini və hər bir qərar parametrinin təsirini izləyin.</p></div><span className="portal-transparent-label"><ShieldCheck size={14} /> İzah olunan AI qərarları</span></div>
      <section className="portal-priority-model"><div><span><Bot size={24} /></span><div><h2>Prioritet necə hesablanır?</h2><p>AI hər sənədi beş müstəqil parametr üzrə qiymətləndirir. Ümumi bal 100 üzərindədir və siyahı avtomatik olaraq yüksək baldan aşağıya doğru sıralanır.</p></div></div><div className="portal-priority-model-metrics"><span><strong>{pending.length}</strong>Aktiv sənəd</span><span><strong>{averageScore}</strong>Orta AI balı</span><span><strong>{urgent.length}</strong>Yüksək prioritet</span></div></section>
      <div className="portal-parameter-grid"><div><span><Clock3 size={20} /></span><div><strong>İcra müddəti</strong><small>Son icra tarixinə qalan vaxt</small></div><b>40 bal</b></div><div><span><Zap size={20} /></span><div><strong>Mətnin təcililiyi</strong><small>Təcili icra ifadələrinin aşkarı</small></div><b>20 bal</b></div><div><span><Scale size={20} /></span><div><strong>Hüquqi və strateji əhəmiyyət</strong><small>İcra, təsdiq və rəsmi öhdəliklər</small></div><b>20 bal</b></div><div><span><UsersRound size={20} /></span><div><strong>Təsir dairəsi</strong><small>Göndərən və aid olduğu proses</small></div><b>10 bal</b></div><div><span><Paperclip size={20} /></span><div><strong>Əlavələrin tamlığı</strong><small>Təsdiqedici sənədlərin mövcudluğu</small></div><b>10 bal</b></div></div>
      <section className="portal-content-card portal-priority-analysis-list"><div className="portal-section-heading"><div><h2>Prioritet sıralaması <span className="portal-ai-mini"><Sparkles size={10} /> AI</span></h2><p>Balın üzərinə deyil, sənədin adına klikləyərək ətraflı əsaslandırmaya baxın</p></div><span>{ranked.length} aktiv sənəd</span></div>{ranked.map((document, index) => { const priority = analyzePriority(document); return <button type="button" className="portal-priority-analysis-row" key={document.id} onClick={() => onSelect(document.id)}><span className={`portal-priority-rank-number ${priorityClass(priority.level)}`}>{String(index + 1).padStart(2, '0')}</span><div className="portal-priority-row-main"><div>{priorityBadge(document)}<small>{document.id}</small></div><strong>{document.subject}</strong><p><Clock3 size={12} /> {formatFullDate(document.deadline)} <i /> {document.senderName}</p><div className="portal-row-factor-preview">{priority.factors.map(factor => <span key={factor.label} title={`${factor.label}: ${factor.detail}`}>{factor.label}<b>{factor.score}/{factor.max}</b></span>)}</div></div><span className={`portal-priority-total ${priorityClass(priority.level)}`}><strong>{priority.score}</strong><small>/ 100 bal</small></span><ChevronRight size={18} /></button>; })}{!ranked.length && <div className="portal-empty-state"><CheckCheck size={34} /><h3>Aktiv sənəd yoxdur</h3><p>Yeni sənəd daxil olduqda AI prioriteti burada görünəcək.</p></div>}</section>
      <div className="portal-priority-legend"><span><TimerReset size={15} /> Bal yeniləmələri icra müddəti və sənədin cari məlumatları əsasında aparılır.</span><span><CircleAlert size={15} /> Yüksək prioritet avtomatik imza mənasına gəlmir; son qərarı struktur rəhbəri verir.</span></div>
    </>
  );

  return section === 'dashboard' ? dashboard() : section === 'priorities' ? priorities() : documentList();
}
