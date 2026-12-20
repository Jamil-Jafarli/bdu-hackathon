import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  FileSearch,
  RefreshCw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { ApiError, portalApi } from './api';
import { formatFullDate, type PortalDocument } from './portalData';
import type {
  DocumentValidationReport,
  ValidationClassification,
  ValidationSeverity,
} from './validation';

type Props = {
  document: PortalDocument;
  canRun: boolean;
  onValidated: (documentId: string, report: DocumentValidationReport) => void;
};

const classificationLabels: Record<ValidationClassification, string> = {
  confirmed_error: 'Təsdiqlənmiş xəta',
  potential_issue: 'Potensial problem',
  human_verification: 'İnsan təsdiqi tələb edir',
};

const severityLabels: Record<ValidationSeverity, string> = {
  critical: 'Kritik',
  high: 'Yüksək',
  medium: 'Orta',
  low: 'Aşağı',
};

export default function DocumentValidation({ document, canRun, onValidated }: Props) {
  const [report, setReport] = useState<DocumentValidationReport | undefined>(document.validation);
  const [busy, setBusy] = useState(!document.validation && canRun);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const refreshUnavailable = canRun && document.validation?.aiStatus === 'unavailable';
    setReport(refreshUnavailable ? undefined : document.validation);
    setError('');
    if (document.validation && !refreshUnavailable) {
      setBusy(false);
      return () => { active = false; };
    }
    if (!canRun) {
      setBusy(false);
      return () => { active = false; };
    }
    setBusy(true);
    portalApi.validate(document.id)
      .then(result => {
        if (!active) return;
        setReport(result);
        onValidated(document.id, result);
      })
      .catch(requestError => { if (active) setError(requestError instanceof Error ? requestError.message : 'AI yoxlama başladıla bilmədi.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [document.id, document.validation?.id]);

  const retry = async () => {
    setBusy(true);
    setError('');
    try {
      const result = await portalApi.validate(document.id, true);
      setReport(result);
      onValidated(document.id, result);
    } catch (requestError) {
      setError(requestError instanceof ApiError && requestError.status === 403 ? 'Bu sənədi yoxlamaq səlahiyyətiniz yoxdur.' : requestError instanceof Error ? requestError.message : 'AI yoxlama başladıla bilmədi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="portal-validation-card" aria-labelledby={`validation-title-${document.id}`}>
      <div className="portal-validation-heading">
        <span><FileSearch size={21} /></span>
        <div><strong id={`validation-title-${document.id}`}>AI sənəd validasiyası</strong><small>Rekvizit, struktur və hüquqi-inzibati uyğunluq</small></div>
        {report?.status === 'complete' ? <ShieldCheck size={18} /> : <Scale size={18} />}
      </div>
      {busy && <div className="portal-validation-loading" role="status"><RefreshCw size={20} className="spinning" /><strong>Sənəd avtomatik təhlil olunur...</strong><span>Mütləq sahələr, struktur, qoşmalar və inzibati uyğunluq yoxlanılır</span></div>}
      {error && <div className="portal-validation-error" role="alert"><CircleAlert size={17} /><span>{error}</span></div>}
      {!busy && !report && !error && <div className="portal-validation-waiting"><Scale size={20} /><p>Hesabat məsul struktur tərəfindən yaradıldıqdan sonra burada göstəriləcək.</p></div>}
      {report && (
        <>
          <div className={`portal-validation-summary ${report.status}`}>
            {report.status === 'complete' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            <div><strong>{report.status === 'complete' ? 'AI yoxlaması tamamlanıb' : 'Yoxlama natamamdır'}</strong><p>{report.summary}</p></div>
          </div>
          <div className="portal-validation-counts" aria-label="Yoxlama nəticələrinin sayı">
            <span className="confirmed"><b>{report.counts.confirmed}</b> təsdiqlənmiş xəta</span>
            <span className="potential"><b>{report.counts.potential}</b> potensial problem</span>
            <span className="review"><b>{report.counts.humanVerification}</b> insan təsdiqi</span>
          </div>
          {report.error && <div className="portal-validation-provider-error" role="alert"><AlertTriangle size={15} /><span>{report.error}</span></div>}
          <div className="portal-validation-findings">
            {report.findings.map((finding, index) => (
              <details key={`${finding.source}-${finding.id}-${index}`} className={`portal-validation-finding ${finding.classification}`} open={index === 0}>
                <summary><span className={`portal-validation-severity ${finding.severity}`}>{severityLabels[finding.severity]}</span><span><strong>{finding.title}</strong><small>{classificationLabels[finding.classification]} · {finding.source === 'ai' ? 'AI' : 'Rekvizit qaydası'}</small></span></summary>
                <div className="portal-validation-finding-body">
                  <p>{finding.explanation}</p>
                  <dl><div><dt>Sənəd bölməsi</dt><dd>{finding.section}</dd></div><div><dt>Tövsiyə olunan düzəliş</dt><dd>{finding.recommendation}</dd></div>{finding.evidence && <div><dt>Sübut</dt><dd>{finding.evidence}</dd></div>}</dl>
                </div>
              </details>
            ))}
            {!report.findings.length && <div className="portal-validation-clean"><CheckCircle2 size={19} /><span>Bu yoxlamada təsdiqlənmiş uyğunsuzluq aşkarlanmayıb.</span></div>}
          </div>
          <div className="portal-validation-meta"><span>{formatFullDate(report.createdAt)}{report.model ? ` · ${report.model}` : ''}</span>{canRun && <button type="button" onClick={retry} disabled={busy}><RefreshCw size={13} /> Yenidən AI yoxla</button>}</div>
          <p className="portal-validation-disclaimer">{report.disclaimer}</p>
        </>
      )}
    </section>
  );
}
