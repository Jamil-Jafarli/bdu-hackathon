import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Building2,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheckBig,
  Clock3,
  Eye,
  FileSearch,
  FileText,
  Inbox,
  Info,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  analyzeLetter,
  departmentById,
  departments,
  initialIncomingLetters,
  type IncomingLetter,
  type LetterAnalysis,
} from './letterRouting';

type Filter = 'all' | 'wrong' | 'correct' | 'review';
type NewLetterForm = {
  sender: string;
  subject: string;
  content: string;
  currentDepartmentId: string;
};

const emptyNewLetter: NewLetterForm = {
  sender: '',
  subject: '',
  content: '',
  currentDepartmentId: 'documents',
};

function loadLetters(): IncomingLetter[] {
  try {
    const saved = localStorage.getItem('bdu-incoming-letters');
    return saved ? JSON.parse(saved) as IncomingLetter[] : initialIncomingLetters;
  } catch {
    return initialIncomingLetters;
  }
}

function RoutingStatus({ status }: { status: LetterAnalysis['status'] }) {
  if (status === 'correct') return <span className="routing-status correct"><CircleCheckBig size={13} /> Düzgün idarədə</span>;
  if (status === 'wrong') return <span className="routing-status wrong"><CircleAlert size={13} /> Yanlış idarədə</span>;
  return <span className="routing-status review"><Clock3 size={13} /> Əl ilə baxış</span>;
}

function Confidence({ value, compact = false }: { value: number; compact?: boolean }) {
  if (compact) {
    return <div className="confidence-compact"><div><i style={{ width: `${value}%` }} /></div><strong>{value}%</strong></div>;
  }
  return (
    <div className="confidence-ring" style={{ background: `conic-gradient(#278f7d ${value}%, #e6eeeb 0)` }}>
      <div><strong>{value}%</strong><span>AI etibarı</span></div>
    </div>
  );
}

export default function IncomingLetters({ onNotify }: { onNotify: (message: string) => void }) {
  const [letters, setLetters] = useState<IncomingLetter[]>(loadLetters);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [redirectId, setRedirectId] = useState<string | null>(null);
  const [checkingAll, setCheckingAll] = useState(false);
  const [lastCheck, setLastCheck] = useState('Bu gün, 09:45');
  const [newOpen, setNewOpen] = useState(false);
  const [newLetter, setNewLetter] = useState<NewLetterForm>(emptyNewLetter);
  const [newAnalysis, setNewAnalysis] = useState<LetterAnalysis | null>(null);
  const [analyzingNew, setAnalyzingNew] = useState(false);

  useEffect(() => {
    localStorage.setItem('bdu-incoming-letters', JSON.stringify(letters));
  }, [letters]);

  const analyses = new Map(letters.map(letter => [letter.id, analyzeLetter(letter)]));
  const selectedLetter = letters.find(letter => letter.id === selectedId);
  const selectedAnalysis = selectedLetter ? analyses.get(selectedLetter.id) : undefined;
  const redirectLetter = letters.find(letter => letter.id === redirectId);
  const redirectAnalysis = redirectLetter ? analyses.get(redirectLetter.id) : undefined;
  const wrongCount = letters.filter(letter => analyses.get(letter.id)?.status === 'wrong').length;
  const correctCount = letters.filter(letter => analyses.get(letter.id)?.status === 'correct').length;
  const reviewCount = letters.filter(letter => analyses.get(letter.id)?.status === 'review').length;
  const averageConfidence = letters.length
    ? Math.round(letters.reduce((sum, letter) => sum + (analyses.get(letter.id)?.confidence || 0), 0) / letters.length)
    : 0;

  const filteredLetters = letters.filter(letter => {
    const analysis = analyses.get(letter.id)!;
    const normalized = query.toLocaleLowerCase('az-AZ');
    const matchesQuery = letter.subject.toLocaleLowerCase('az-AZ').includes(normalized)
      || letter.sender.toLocaleLowerCase('az-AZ').includes(normalized)
      || letter.id.toLocaleLowerCase('az-AZ').includes(normalized);
    return matchesQuery && (filter === 'all' || analysis.status === filter);
  });

  const recheckAll = () => {
    setCheckingAll(true);
    window.setTimeout(() => {
      setCheckingAll(false);
      setLastCheck(new Intl.DateTimeFormat('az-AZ', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
      onNotify(`${letters.length} məktub AI tərəfindən yenidən yoxlanıldı`);
    }, 850);
  };

  const confirmRedirect = () => {
    if (!redirectLetter || !redirectAnalysis) return;
    const target = departmentById(redirectAnalysis.recommendedDepartmentId);
    setLetters(previous => previous.map(letter => letter.id === redirectLetter.id ? {
      ...letter,
      previousDepartmentId: letter.currentDepartmentId,
      currentDepartmentId: target.id,
    } : letter));
    setRedirectId(null);
    onNotify(`${redirectLetter.id} ${target.name} ünvanına yönləndirildi`);
  };

  const updateNewLetter = (key: keyof NewLetterForm, value: string) => {
    setNewLetter(previous => ({ ...previous, [key]: value }));
    setNewAnalysis(null);
  };

  const runNewAnalysis = () => {
    if (!newLetter.sender.trim() || !newLetter.subject.trim() || !newLetter.content.trim()) return;
    setAnalyzingNew(true);
    window.setTimeout(() => {
      setNewAnalysis(analyzeLetter(newLetter));
      setAnalyzingNew(false);
    }, 750);
  };

  const saveNewLetter = () => {
    if (!newAnalysis) return;
    const year = new Date().getFullYear();
    const sequence = 249 + Math.max(0, letters.length - initialIncomingLetters.length);
    const id = `INC-${year}-${String(sequence).padStart(4, '0')}`;
    const receivedAt = new Intl.DateTimeFormat('az-AZ', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date());
    setLetters(previous => [{ id, receivedAt, ...newLetter }, ...previous]);
    setNewOpen(false);
    setNewLetter(emptyNewLetter);
    setNewAnalysis(null);
    setSelectedId(id);
    onNotify(`${id} qeydiyyata alındı və AI marşrutlaşdırması tamamlandı`);
  };

  return (
    <div className="incoming-page">
      <div className="page-title-row">
        <div>
          <div className="breadcrumbs">Sənəd dövriyyəsi <ChevronRight size={13} /> Gələn məktublar</div>
          <h1>Gələn məktublar</h1>
          <p>AI məktubların düzgün icraçı idarəyə çatdığını avtomatik yoxlayır.</p>
        </div>
        <button className="button primary" type="button" onClick={() => setNewOpen(true)}><Plus size={17} /> Yeni məktub yoxla</button>
      </div>

      <div className="incoming-stats">
        <div><span className="stat-icon neutral"><Mail size={21} /></span><div><span>Ümumi məktub</span><strong>{letters.length}</strong><small>Bu gün daxil olanlar</small></div></div>
        <div><span className="stat-icon success"><CircleCheckBig size={21} /></span><div><span>Düzgün idarədə</span><strong>{correctCount}</strong><small>AI tərəfindən təsdiqlənib</small></div></div>
        <div><span className="stat-icon warning"><Shuffle size={21} /></span><div><span>Yönləndirmə tələb edir</span><strong>{wrongCount}</strong><small>Yanlış idarəyə çatıb</small></div></div>
        <div><span className="stat-icon ai"><Sparkles size={21} /></span><div><span>Orta AI etibarı</span><strong>{averageConfidence}%</strong><small>{reviewCount} məktub əl ilə baxışda</small></div></div>
      </div>

      <div className="routing-flow-card">
        <div className="routing-flow-intro"><span><Bot size={23} /></span><div><strong>AI marşrutlaşdırma necə işləyir?</strong><p>Məktubun çatdığı idarə ilə mətninə uyğun icraçı idarə avtomatik müqayisə olunur.</p></div></div>
        <div className="routing-flow-steps"><span><i>1</i> Mövzu və mətn analizi</span><ArrowRight size={15} /><span><i>2</i> İcraçı idarənin təyini</span><ArrowRight size={15} /><span><i>3</i> Ünvanın yoxlanılması</span></div>
      </div>

      <section className="incoming-card">
        <div className="incoming-toolbar">
          <div className="search-box"><Search size={18} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Məktub, göndərən və ya nömrə axtarın" aria-label="Gələn məktublarda axtarış" /></div>
          <div className="incoming-check-actions"><span>Son yoxlama: {lastCheck}</span><button type="button" disabled={checkingAll} onClick={recheckAll}><RefreshCw size={15} className={checkingAll ? 'spinning' : ''} /> {checkingAll ? 'AI yoxlayır...' : 'Hamısını AI ilə yoxla'}</button></div>
        </div>
        <div className="incoming-filters">
          {([
            ['all', 'Hamısı', letters.length],
            ['wrong', 'Yanlış idarədə', wrongCount],
            ['correct', 'Düzgün idarədə', correctCount],
            ['review', 'Əl ilə baxış', reviewCount],
          ] as [Filter, string, number][]).map(([id, label, count]) => <button type="button" key={id} className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>{label}<span>{count}</span></button>)}
        </div>
        {filteredLetters.length ? (
          <div className="incoming-table-wrap">
            <table className="incoming-table">
              <thead><tr><th>Məktub / Göndərən</th><th>Hazırkı idarə</th><th>AI tövsiyəsi</th><th>Etibar</th><th>Yoxlama nəticəsi</th><th><span className="sr-only">Əməliyyatlar</span></th></tr></thead>
              <tbody>
                {filteredLetters.map(letter => {
                  const analysis = analyses.get(letter.id)!;
                  const currentDepartment = departmentById(letter.currentDepartmentId);
                  const recommendedDepartment = departmentById(analysis.recommendedDepartmentId);
                  return (
                    <tr key={letter.id} className={analysis.status === 'wrong' ? 'wrong-row' : ''}>
                      <td><button className="letter-subject-button" type="button" onClick={() => setSelectedId(letter.id)}><span className="letter-icon"><FileText size={19} /></span><span><strong>{letter.subject}</strong><small>{letter.sender}</small><i>{letter.id} · {letter.receivedAt}</i></span></button></td>
                      <td><span className="department-name">{currentDepartment.name}</span>{letter.previousDepartmentId && <small className="redirected-note">AI ilə düzəldilib</small>}</td>
                      <td><span className={`department-name ${analysis.status === 'wrong' ? 'recommended' : ''}`}>{recommendedDepartment.name}</span><small className="letter-category">{analysis.category}</small></td>
                      <td><Confidence value={analysis.confidence} compact /></td>
                      <td><RoutingStatus status={analysis.status} /></td>
                      <td><div className="letter-row-actions">{analysis.status === 'wrong' && <button className="fix-route-button" type="button" onClick={() => setRedirectId(letter.id)}><Shuffle size={14} /> Düzəlt</button>}<button type="button" title="Məktuba və AI nəticəsinə bax" onClick={() => setSelectedId(letter.id)}><Eye size={17} /></button></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <div className="empty-state"><Inbox size={36} /><h3>Məktub tapılmadı</h3><p>Axtarışı və ya status filtrini dəyişin.</p></div>}
      </section>

      {selectedLetter && selectedAnalysis && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedId(null); }}>
          <section className="letter-modal" role="dialog" aria-modal="true" aria-labelledby="letter-modal-title">
            <button className="modal-close" type="button" aria-label="Bağla" onClick={() => setSelectedId(null)}><X size={20} /></button>
            <div className="letter-modal-header"><div><span>{selectedLetter.id} · {selectedLetter.receivedAt}</span><h2 id="letter-modal-title">{selectedLetter.subject}</h2><p>{selectedLetter.sender}</p></div><RoutingStatus status={selectedAnalysis.status} /></div>
            <div className="letter-detail-grid">
              <div className="letter-paper">
                <div className="letter-paper-heading"><FileText size={18} /><strong>Məktubun mətni</strong></div>
                <dl><div><dt>Göndərən</dt><dd>{selectedLetter.sender}</dd></div><div><dt>Daxil olma tarixi</dt><dd>{selectedLetter.receivedAt}</dd></div><div><dt>Hazırkı idarə</dt><dd>{departmentById(selectedLetter.currentDepartmentId).name}</dd></div></dl>
                <p>{selectedLetter.content}</p>
                {selectedLetter.previousDepartmentId && <div className="previous-route"><Info size={15} /> Əvvəlki idarə: {departmentById(selectedLetter.previousDepartmentId).name}</div>}
              </div>
              <div className="letter-ai-panel">
                <div className="ai-analysis-title"><span><Sparkles size={19} /></span><div><strong>AI marşrutlaşdırma nəticəsi</strong><small>Mövzu, mətn və cari ünvan müqayisəsi</small></div></div>
                <div className="analysis-confidence"><Confidence value={selectedAnalysis.confidence} /><div><span>Müəyyən edilən kateqoriya</span><strong>{selectedAnalysis.category}</strong></div></div>
                <div className="route-comparison">
                  <div className={selectedAnalysis.status === 'wrong' ? 'incorrect' : ''}><span>Hazırkı idarə</span><strong>{departmentById(selectedLetter.currentDepartmentId).name}</strong></div>
                  <ArrowRight size={18} />
                  <div className="recommended"><span>AI tərəfindən düzgün idarə</span><strong>{departmentById(selectedAnalysis.recommendedDepartmentId).name}</strong></div>
                </div>
                <div className="analysis-rationale"><strong>Qərarın əsaslandırılması</strong><p>{selectedAnalysis.rationale}</p>{selectedAnalysis.matchedTerms.length > 0 && <div className="matched-terms">{selectedAnalysis.matchedTerms.map(term => <span key={term}>{term}</span>)}</div>}</div>
                {selectedAnalysis.status === 'correct' && <div className="analysis-outcome correct"><CircleCheckBig size={18} /><div><strong>Ünvan uyğundur</strong><span>Məktub düzgün icraçı idarəyə çatıb, əlavə yönləndirmə tələb olunmur.</span></div></div>}
                {selectedAnalysis.status === 'wrong' && <div className="analysis-outcome wrong"><CircleAlert size={18} /><div><strong>Ünvan uyğunsuzluğu aşkarlandı</strong><span>Məktub hazırkı idarə ilə uyğun deyil. AI tövsiyə olunan icraçıya yönləndirilməlidir.</span></div></div>}
                {selectedAnalysis.status === 'review' && <div className="analysis-outcome review"><Clock3 size={18} /><div><strong>Əl ilə baxış tələb olunur</strong><span>AI kifayət qədər sübut tapmadığı üçün avtomatik yönləndirmə təklif etmir.</span></div></div>}
              </div>
            </div>
            <div className="letter-modal-actions"><button className="button secondary" type="button" onClick={() => setSelectedId(null)}>Bağla</button>{selectedAnalysis.status === 'wrong' && <button className="button primary" type="button" onClick={() => { setSelectedId(null); setRedirectId(selectedLetter.id); }}><Shuffle size={16} /> Düzgün idarəyə yönləndir</button>}</div>
          </section>
        </div>
      )}

      {redirectLetter && redirectAnalysis && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setRedirectId(null); }}>
          <section className="redirect-modal" role="dialog" aria-modal="true" aria-labelledby="redirect-title">
            <button className="modal-close" type="button" aria-label="Bağla" onClick={() => setRedirectId(null)}><X size={20} /></button>
            <span className="redirect-modal-icon"><Shuffle size={26} /></span>
            <span className="ai-decision-label"><Sparkles size={13} /> AI tərəfindən uyğunsuzluq təsdiqləndi</span>
            <h2 id="redirect-title">Yönləndirməni təsdiqləyin</h2>
            <p>“{redirectLetter.subject}” mövzulu məktubun icraçı idarəsi dəyişdiriləcək.</p>
            <div className="redirect-route"><div><span>Hazırkı idarə</span><strong>{departmentById(redirectLetter.currentDepartmentId).name}</strong></div><ArrowRight size={20} /><div><span>Düzgün idarə · {redirectAnalysis.confidence}% etibar</span><strong>{departmentById(redirectAnalysis.recommendedDepartmentId).name}</strong></div></div>
            <div className="redirect-reason"><Info size={16} /><span>{redirectAnalysis.rationale}</span></div>
            <div className="redirect-actions"><button className="button secondary" type="button" onClick={() => setRedirectId(null)}>Ləğv et</button><button className="button primary" type="button" onClick={confirmRedirect}><Send size={16} /> Təsdiqlə və yönləndir</button></div>
          </section>
        </div>
      )}

      {newOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setNewOpen(false); }}>
          <section className="new-letter-modal" role="dialog" aria-modal="true" aria-labelledby="new-letter-title">
            <button className="modal-close" type="button" aria-label="Bağla" onClick={() => setNewOpen(false)}><X size={20} /></button>
            <span className="new-letter-icon"><FileSearch size={25} /></span>
            <h2 id="new-letter-title">Yeni məktubun AI yoxlaması</h2>
            <p>Məktubun məlumatlarını daxil edin. AI düzgün icraçını müəyyən edib cari idarə ilə müqayisə edəcək.</p>
            <div className="form-grid">
              <label className="field"><span>Göndərən <b>*</b></span><input value={newLetter.sender} onChange={event => updateNewLetter('sender', event.target.value)} placeholder="Qurum və ya şəxsin adı" /></label>
              <label className="field"><span>Məktubun daxil olduğu idarə</span><span className="select-wrap"><select value={newLetter.currentDepartmentId} onChange={event => updateNewLetter('currentDepartmentId', event.target.value)}>{departments.map(department => <option value={department.id} key={department.id}>{department.name}</option>)}</select><ChevronRight size={15} /></span></label>
              <label className="field full"><span>Məktubun mövzusu <b>*</b></span><input value={newLetter.subject} onChange={event => updateNewLetter('subject', event.target.value)} placeholder="Məsələn, Akademik məzuniyyət üçün ərizə" /></label>
              <label className="field full"><span>Məktubun mətni <b>*</b></span><textarea rows={5} value={newLetter.content} onChange={event => updateNewLetter('content', event.target.value)} placeholder="Məktubun mətnini və ya əsas məzmununu daxil edin..." /></label>
            </div>
            {analyzingNew && <div className="new-analysis-loading"><Bot size={20} /><div><strong>AI məktubu təhlil edir...</strong><span>Açar ifadələr, kateqoriya və icraçı idarə yoxlanılır</span></div><RefreshCw size={18} className="spinning" /></div>}
            {newAnalysis && !analyzingNew && <div className={`new-analysis-result ${newAnalysis.status}`}><div className="new-analysis-top"><span><Sparkles size={18} /></span><div><small>AI nəticəsi · {newAnalysis.confidence}% etibar</small><strong>{newAnalysis.category}</strong></div><RoutingStatus status={newAnalysis.status} /></div><div className="new-analysis-route"><Building2 size={17} /><div><span>Tövsiyə olunan icraçı idarə</span><strong>{departmentById(newAnalysis.recommendedDepartmentId).name}</strong></div></div><p>{newAnalysis.rationale}</p></div>}
            <div className="new-letter-actions"><button className="button secondary" type="button" onClick={() => setNewOpen(false)}>Ləğv et</button>{!newAnalysis ? <button className="button primary" type="button" disabled={analyzingNew || !newLetter.sender.trim() || !newLetter.subject.trim() || !newLetter.content.trim()} onClick={runNewAnalysis}><Sparkles size={16} /> {analyzingNew ? 'Təhlil edilir...' : 'AI ilə təyin et'}</button> : <><button className="button secondary" type="button" onClick={runNewAnalysis}><RefreshCw size={15} /> Yenidən analiz et</button><button className="button primary" type="button" onClick={saveNewLetter}><Check size={16} /> Qeydiyyata al</button></>}</div>
          </section>
        </div>
      )}
    </div>
  );
}
