import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Building2,
  Check,
  CheckCheck,
  CircleAlert,
  CircleX,
  Clock3,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Info,
  LockKeyhole,
  Paperclip,
  PenLine,
  RefreshCw,
  Route,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stamp,
  Undo2,
  X,
} from 'lucide-react';
import {
  analyzePortalRoute,
  analyzePriority,
  departmentName,
  downloadPortalAttachment,
  downloadPortalDocument,
  formatFullDate,
  formatPortalDate,
  getAttachmentText,
  portalDocumentStatusLabel,
  summarizeDocument,
  type DocumentAttachment,
  type DocumentSignature,
  type PortalDecisionAction,
  type PortalDocument,
  type PortalUser,
} from './portalData';
import type { DocumentValidationReport } from './validation';
import DocumentValidation from './DocumentValidation';

type Props = {
  document: PortalDocument;
  user: PortalUser;
  onClose: () => void;
  onSigned: (documentId: string, signature: DocumentSignature) => Promise<void>;
  onDecision: (documentId: string, action: Exclude<PortalDecisionAction, 'approved'>, note: string) => Promise<void>;
  onRedirect: (documentId: string, departmentId: string) => Promise<void>;
  onValidation: (documentId: string, report: DocumentValidationReport) => void;
  onNotify: (message: string) => void;
};

export default function PortalDocumentModal({ document, user, onClose, onSigned, onDecision, onRedirect, onValidation, onNotify }: Props) {
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [signatureCode, setSignatureCode] = useState('');
  const [signatureAccepted, setSignatureAccepted] = useState(false);
  const [signatureError, setSignatureError] = useState('');
  const [signing, setSigning] = useState(false);
  const [redirectOpen, setRedirectOpen] = useState(false);
  const [decisionAction, setDecisionAction] = useState<Exclude<PortalDecisionAction, 'approved'> | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [selectedAttachment, setSelectedAttachment] = useState<DocumentAttachment | null>(null);
  const isHead = user.role === 'head';
  const priority = analyzePriority(document);
  const route = analyzePortalRoute(document);
  const summary = summarizeDocument(document);

  useEffect(() => {
    setSignatureOpen(false);
    setRedirectOpen(false);
    setSignatureCode('');
    setSignatureAccepted(false);
    setSignatureError('');
    setDecisionAction(null);
    setDecisionNote('');
    setSelectedAttachment(null);
  }, [document.id]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (selectedAttachment) setSelectedAttachment(null);
        else if (decisionAction) setDecisionAction(null);
        else if (signatureOpen) setSignatureOpen(false);
        else if (redirectOpen) setRedirectOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [decisionAction, onClose, redirectOpen, selectedAttachment, signatureOpen]);

  const refreshSummary = () => {
    setSummaryLoading(true);
    window.setTimeout(() => {
      setSummaryLoading(false);
      onNotify('AI xülasə və prioritet göstəriciləri yeniləndi');
    }, 650);
  };

  const confirmSignature = async () => {
    if (signatureCode !== '123456') {
      setSignatureError('Demo təsdiq kodunu düzgün daxil edin: 123456');
      return;
    }
    if (!signatureAccepted) return;
    setSigning(true);
    try {
      const signature: DocumentSignature = {
        signerId: user.id,
        signerName: user.name,
        signerTitle: user.title,
        signedAt: new Date().toISOString(),
        certificate: `ASAN-DEMO-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
        method: 'Asan İmza',
      };
      await onSigned(document.id, signature);
      setSignatureOpen(false);
      onNotify(`${document.id} sənədinə viza qoyuldu və Asan İmza ilə təsdiqləndi`);
    } catch (error) {
      setSignatureError(error instanceof Error ? error.message : 'Sənəd təsdiqlənə bilmədi.');
    } finally {
      setSigning(false);
    }
  };

  return (
    <div className="portal-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !signatureOpen && !redirectOpen && !decisionAction && !selectedAttachment) onClose(); }}>
      <section className="portal-document-modal" role="dialog" aria-modal="true" aria-labelledby="portal-document-title">
        <header className="portal-document-modal-head">
          <div><span>{document.id} <i /> {document.source}</span><h2 id="portal-document-title">{document.subject}</h2><p>{document.senderName} · {formatPortalDate(document.receivedAt, true)}</p></div>
          <div className="portal-document-modal-head-actions"><span className={`portal-status ${document.status}`}>{document.status === 'signed' ? <CheckCheck size={14} /> : document.status === 'rejected' ? <CircleX size={14} /> : document.status === 'returned' ? <Undo2 size={14} /> : <Clock3 size={14} />}{portalDocumentStatusLabel(document)}</span><button type="button" aria-label="Sənəd pəncərəsini bağla" onClick={onClose}><X size={21} /></button></div>
        </header>
        <div className="portal-document-modal-body">
          <div className="portal-document-original">
            <div className="portal-original-toolbar"><span><FileText size={16} /> Sənədin mətni</span><button type="button" onClick={() => downloadPortalDocument(document)}><Download size={15} /> Endir</button></div>
            <div className="portal-original-paper">
              <div className="portal-original-brand"><img src="/assets/bdu-logo.png" alt="BDU" /><span>BAKI DÖVLƏT UNİVERSİTETİ<small>Rəsmi sənəd mübadiləsi</small></span></div>
              <dl><div><dt>Göndərən</dt><dd>{document.senderName}<small>{document.senderTitle}</small></dd></div><div><dt>İcraçı struktur</dt><dd>{departmentName(document.departmentId)}</dd></div><div><dt>Son icra tarixi</dt><dd>{formatFullDate(document.deadline)}</dd></div></dl>
              <p>{document.content}</p>
              <div className="portal-original-sender"><span>{document.senderName}</span><small>{document.senderTitle}</small></div>
              {document.signature && <div className="portal-paper-signature"><div className="portal-signature-script">{document.signature.signerName}</div><strong>{document.signature.signerName}</strong><span>{document.signature.signerTitle} · {departmentName(document.departmentId)}</span><small><ShieldCheck size={12} /> Asan İmza · {document.signature.certificate}</small><time>{formatFullDate(document.signature.signedAt)}</time></div>}
            </div>
            <div className="portal-document-attachments"><div><Paperclip size={15} /><strong>Əlavə sənədlər</strong><span>{document.attachments.length}</span></div>{document.attachments.length ? document.attachments.map(attachment => <button type="button" className="portal-attachment-button" key={attachment.name} onClick={() => setSelectedAttachment(attachment)} aria-label={`${attachment.name} qoşmasını aç`}><FileText size={17} /><span>{attachment.name}<small>{attachment.size}</small></span><Eye size={16} /></button>) : <p>Əlavə sənəd təqdim edilməyib.</p>}</div>
          </div>

          <aside className="portal-document-analysis">
            <DocumentValidation document={document} canRun={isHead} onValidated={onValidation} />
            {document.decision && (
              <section className={`portal-decision-result ${document.decision.action}`}>
                {document.decision.action === 'approved' ? <Stamp size={22} /> : document.decision.action === 'rejected' ? <CircleX size={22} /> : <Undo2 size={22} />}
                <div><strong>{document.decision.action === 'approved' ? 'Sənədə viza qoyulub' : document.decision.action === 'rejected' ? 'Müraciətə imtina verilib' : 'Sənəd düzəlişə qaytarılıb'}</strong><p>{document.decision.note}</p><small>{document.decision.deciderName} · {formatFullDate(document.decision.decidedAt)}</small></div>
              </section>
            )}
            {isHead ? (
              <>
                <section className="portal-ai-summary-card">
                  <div className="portal-analysis-card-title"><span><Bot size={20} /></span><div><strong>AI sənəd xülasəsi</strong><small>Mətnin avtomatik semantik təhlili</small></div><Sparkles size={14} /></div>
                  {summaryLoading ? <div className="portal-summary-loading"><RefreshCw size={20} className="spinning" /><strong>Sənəd yenidən təhlil edilir...</strong><span>Əsas məqsəd və icra addımları çıxarılır</span></div> : <><p className="portal-ai-summary-text">{summary.text}</p><div className="portal-ai-action"><strong>Tələb olunan addım</strong><p>{summary.action}</p></div><div className="portal-summary-keypoints">{summary.keyPoints.map(point => <span key={point}>{point}</span>)}</div></>}
                  <button className="portal-summary-refresh" type="button" onClick={refreshSummary} disabled={summaryLoading}><RefreshCw size={13} /> Xülasəni yenilə</button>
                </section>

                <section className="portal-priority-detail">
                  <div className="portal-priority-detail-top"><div><span>AI prioritet balı</span><strong>{priority.score}<small>/100</small></strong></div><span className={`portal-priority-badge ${priority.level === 'Təcili' ? 'urgent' : priority.level === 'Yüksək' ? 'high' : priority.level === 'Orta' ? 'medium' : 'normal'}`}>{priority.level}</span></div>
                  <div className="portal-priority-track"><i style={{ width: `${priority.score}%` }} /></div>
                  <p>{priority.recommendedAction}</p>
                  <div className="portal-priority-factors">{priority.factors.map(factor => <div key={factor.label}><div><span>{factor.label}</span><strong>{factor.score}<small>/{factor.max}</small></strong></div><div className="portal-factor-track"><i style={{ width: `${factor.score / factor.max * 100}%` }} /></div><small>{factor.detail}</small></div>)}</div>
                </section>

                <section className={`portal-route-check ${route.correct ? 'correct' : 'wrong'}`}>
                  <div>{route.correct ? <CheckCheck size={18} /> : <CircleAlert size={18} />}<strong>{route.correct ? 'Sənəd düzgün strukturdadır' : 'Yanlış struktur aşkarlandı'}</strong><span>{route.confidence}% etibar</span></div>
                  <p>{route.rationale}</p>
                  {!route.correct && <div className="portal-route-target"><Building2 size={15} /><div><span>AI tövsiyə etdiyi icraçı</span><strong>{departmentName(route.departmentId)}</strong></div></div>}
                </section>
              </>
            ) : (
              <section className="portal-employee-detail-card"><div><Building2 size={21} /><span>İcraçı struktur<strong>{departmentName(document.departmentId)}</strong></span></div><dl><div><dt>Müraciətin tarixi</dt><dd>{formatFullDate(document.receivedAt)}</dd></div><div><dt>Son icra tarixi</dt><dd>{formatFullDate(document.deadline)}</dd></div><div><dt>Kateqoriya</dt><dd>{document.category}</dd></div></dl>{document.signature ? <div className="portal-employee-signed"><FileCheck2 size={26} /><strong>Sənəd rəhbər tərəfindən imzalanıb</strong><p>{document.signature.signerName} · {formatFullDate(document.signature.signedAt)}</p><button className="portal-primary-button" type="button" onClick={() => downloadPortalDocument(document)}><Download size={16} /> İmzalı sənədi endir</button></div> : document.decision ? null : <div className="portal-employee-waiting"><Clock3 size={21} /><p>Sənəd müvafiq strukturun icra növbəsindədir. İmzalandıqda status bu səhifədə yenilənəcək.</p></div>}</section>
            )}
          </aside>
        </div>
        <footer className="portal-document-modal-footer">
          <button className="portal-secondary-button" type="button" onClick={onClose}>Bağla</button>
          <div className="portal-document-actions">
            {isHead && document.status === 'pending' && <>
              <button className="portal-secondary-button portal-reject-button" type="button" onClick={() => { setDecisionNote(''); setDecisionAction('rejected'); }}><CircleX size={17} /> İmtina et</button>
              <button className="portal-secondary-button portal-return-button" type="button" onClick={() => { setDecisionNote(''); setDecisionAction('returned'); }}><Undo2 size={17} /> Düzəlişə qaytar</button>
              {!route.correct && <button className="portal-primary-button" type="button" onClick={() => setRedirectOpen(true)}><Route size={17} /> Düzgün struktura yönləndir</button>}
              {route.correct && <button className="portal-primary-button portal-sign-button" type="button" onClick={() => setSignatureOpen(true)}><Stamp size={17} /> Viza qoy</button>}
            </>}
            {(!isHead || document.status !== 'pending') && <button className="portal-primary-button" type="button" onClick={() => downloadPortalDocument(document)}><Download size={17} /> {document.status === 'signed' ? 'Təsdiqli sənədi endir' : 'Sənədi endir'}</button>}
          </div>
        </footer>

        {signatureOpen && (
          <div className="portal-inner-modal-backdrop">
            <section className="portal-signature-modal" role="dialog" aria-modal="true" aria-labelledby="portal-signature-title">
              <button className="portal-inner-close" type="button" aria-label="İmza pəncərəsini bağla" onClick={() => setSignatureOpen(false)}><X size={19} /></button>
              <span className="portal-signature-icon"><Smartphone size={29} /></span><span className="portal-signature-eyebrow">ASAN İMZA · DEMO</span><h3 id="portal-signature-title">Viza və imza təsdiqi</h3><p>Sənədin icrasına viza qoymaq üçün mobil identifikasiyanı tamamlayın.</p>
              <div className="portal-signature-document"><FileCheck2 size={20} /><div><strong>{document.subject}</strong><span>{document.id}</span></div></div>
              <dl><div><dt>İmzalayan</dt><dd>{user.name}</dd></div><div><dt>Vəzifə</dt><dd>{user.title}</dd></div><div><dt>Mobil nömrə</dt><dd>{user.phone}</dd></div></dl>
              <label className="portal-signature-code"><span>Mobil təsdiq kodu</span><div><LockKeyhole size={17} /><input value={signatureCode} onChange={event => { setSignatureCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setSignatureError(''); }} placeholder="6 rəqəmli kod" inputMode="numeric" autoComplete="one-time-code" autoFocus /></div><small>Demo üçün kod: <button type="button" onClick={() => { setSignatureCode('123456'); setSignatureError(''); }}>123456</button></small></label>
              <label className="portal-signature-consent"><input type="checkbox" checked={signatureAccepted} onChange={event => setSignatureAccepted(event.target.checked)} /><span>{signatureAccepted && <Check size={12} />}</span><p>Sənədin mətni ilə tanış oldum və ona viza qoyub <strong>Asan İmza</strong> ilə təsdiqləməyə razılıq verirəm.</p></label>
              {signatureError && <div className="portal-signature-error" role="alert"><CircleAlert size={14} /> {signatureError}</div>}
              <button className="portal-primary-button portal-signature-submit" type="button" disabled={signing || signatureCode.length !== 6 || !signatureAccepted} onClick={confirmSignature}>{signing ? <RefreshCw size={17} className="spinning" /> : <PenLine size={17} />}{signing ? 'Asan İmza təsdiqlənir...' : 'Viza qoy və imzala'}<ArrowRight size={16} /></button>
              <div className="portal-signature-note"><ShieldCheck size={13} /> Bu, hakaton üçün Asan İmza simulyasiyasıdır.</div>
            </section>
          </div>
        )}

        {redirectOpen && (
          <div className="portal-inner-modal-backdrop">
            <section className="portal-redirect-modal" role="dialog" aria-modal="true" aria-labelledby="portal-redirect-title">
              <span><Route size={28} /></span><h3 id="portal-redirect-title">İcraçı strukturu dəyişin</h3><p>AI analizi sənədin başqa strukturun səlahiyyətində olduğunu müəyyən edib.</p>
              <div className="portal-redirect-route"><div><span>Hazırkı struktur</span><strong>{departmentName(document.departmentId)}</strong></div><ArrowRight size={19} /><div><span>Düzgün struktur · {route.confidence}%</span><strong>{departmentName(route.departmentId)}</strong></div></div>
              <div className="portal-redirect-info"><Info size={15} /> Yönləndirmədən sonra sənəd yeni strukturun rəhbərinin icra növbəsinə düşəcək.</div>
              <div><button className="portal-secondary-button" type="button" onClick={() => setRedirectOpen(false)}>Ləğv et</button><button className="portal-primary-button" type="button" onClick={() => { void onRedirect(document.id, route.departmentId).catch(error => onNotify(error instanceof Error ? error.message : 'Yönləndirmə saxlanıla bilmədi')); }}><Route size={16} /> Təsdiqlə və yönləndir</button></div>
            </section>
          </div>
        )}

        {decisionAction && (
          <div className="portal-inner-modal-backdrop">
            <section className={`portal-signature-modal portal-decision-modal ${decisionAction}`} role="dialog" aria-modal="true" aria-labelledby="portal-decision-title">
              <button className="portal-inner-close" type="button" aria-label="Qərar pəncərəsini bağla" onClick={() => setDecisionAction(null)}><X size={19} /></button>
              <span className="portal-signature-icon">{decisionAction === 'rejected' ? <CircleX size={29} /> : <Undo2 size={29} />}</span>
              <h3 id="portal-decision-title">{decisionAction === 'rejected' ? 'Müraciətə imtina verin' : 'Sənədi düzəlişə qaytarın'}</h3>
              <p>{decisionAction === 'rejected' ? 'İmtina qərarı və əsaslandırma müəllifə göndəriləcək.' : 'Müəllif qeydinizi görəcək və düzəlişlə bağlı məlumat alacaq.'}</p>
              <label className="portal-decision-reason"><span>{decisionAction === 'rejected' ? 'İmtinanın səbəbi' : 'Düzəldilməli məqamlar'} <b>*</b></span><textarea rows={5} value={decisionNote} onChange={event => setDecisionNote(event.target.value)} placeholder={decisionAction === 'rejected' ? 'İmtina qərarını aydın şəkildə əsaslandırın...' : 'Hansı məlumatların və ya sənədlərin düzəldilməli olduğunu yazın...'} autoFocus /></label>
              <div className="portal-decision-modal-actions"><button className="portal-secondary-button" type="button" onClick={() => setDecisionAction(null)}>Ləğv et</button><button className={`portal-primary-button ${decisionAction === 'rejected' ? 'portal-reject-confirm' : ''}`} type="button" disabled={decisionNote.trim().length < 3} onClick={async () => { try { await onDecision(document.id, decisionAction, decisionNote.trim()); setDecisionAction(null); } catch (error) { onNotify(error instanceof Error ? error.message : 'Qərar saxlanıla bilmədi'); } }}>{decisionAction === 'rejected' ? <CircleX size={16} /> : <Undo2 size={16} />}{decisionAction === 'rejected' ? 'İmtinanı təsdiqlə' : 'Müəllifə qaytar'}</button></div>
            </section>
          </div>
        )}

        {selectedAttachment && (
          <div className="portal-inner-modal-backdrop">
            <section className="portal-attachment-modal" role="dialog" aria-modal="true" aria-labelledby="portal-attachment-title">
              <button className="portal-inner-close" type="button" aria-label="Qoşma pəncərəsini bağla" onClick={() => setSelectedAttachment(null)}><X size={19} /></button>
              <div className="portal-attachment-modal-head"><span><FileText size={25} /></span><div><h3 id="portal-attachment-title">{selectedAttachment.name}</h3><p>{selectedAttachment.size} · {document.id}</p></div></div>
              <div className="portal-attachment-preview">
                {selectedAttachment.dataUrl && selectedAttachment.mimeType?.startsWith('image/') ? <img src={selectedAttachment.dataUrl} alt={selectedAttachment.name} /> : selectedAttachment.dataUrl ? <iframe src={selectedAttachment.dataUrl} title={selectedAttachment.name} /> : <pre>{getAttachmentText(document, selectedAttachment)}</pre>}
              </div>
              <div className="portal-attachment-modal-actions"><button className="portal-secondary-button" type="button" onClick={() => setSelectedAttachment(null)}>Bağla</button><button className="portal-primary-button" type="button" onClick={() => downloadPortalAttachment(document, selectedAttachment)}><Download size={16} /> Qoşmanı endir</button></div>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}
