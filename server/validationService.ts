import { randomUUID } from 'node:crypto';
import type { PortalDocument } from '../src/portalData';
import type { DocumentValidationReport, ValidationFinding } from '../src/validation';
import { AiProviderError, isAiConfigured, requestAiValidation, type AiProviderConfig } from './aiProvider';
import type { BduDatabase } from './database';
import { deterministicValidation, documentFingerprint } from './validationRules';

const disclaimer = 'Bu hesabat avtomatik rekvizit yoxlaması və AI tövsiyələrindən ibarətdir; sənədin hüquqi etibarlılığı barədə yekun qərar deyil. İmza, möhür və hüquqi istinadlar məsul əməkdaş tərəfindən təsdiqlənməlidir.';

function counts(findings: ValidationFinding[]) {
  return {
    confirmed: findings.filter(finding => finding.classification === 'confirmed_error').length,
    potential: findings.filter(finding => finding.classification === 'potential_issue').length,
    humanVerification: findings.filter(finding => finding.classification === 'human_verification').length,
  };
}

export class ValidationService {
  private readonly pending = new Map<string, Promise<DocumentValidationReport>>();
  private aiQueue: Promise<void> = Promise.resolve();

  constructor(readonly database: BduDatabase, readonly config: AiProviderConfig) {}

  latest(document: PortalDocument) {
    return this.database.latestValidation(document.id, documentFingerprint(document));
  }

  async idle() {
    await Promise.all([...this.pending.values()]);
  }

  ensure(document: PortalDocument, actorId: string, force = false) {
    const hash = documentFingerprint(document);
    const existing = this.database.latestValidation(document.id, hash);
    const retryUnavailable = existing?.aiStatus === 'unavailable' && isAiConfigured(this.config);
    if (existing && !force && !retryUnavailable) return Promise.resolve(existing);
    const key = `${document.id}:${hash}`;
    const active = this.pending.get(key);
    if (active) return active;
    const task = this.run(document, hash, actorId).finally(() => this.pending.delete(key));
    this.pending.set(key, task);
    return task;
  }

  private queueAi(document: PortalDocument) {
    const task = this.aiQueue.then(() => requestAiValidation(document, this.config));
    this.aiQueue = task.then(() => undefined, () => undefined);
    return task;
  }

  private async run(document: PortalDocument, hash: string, actorId: string): Promise<DocumentValidationReport> {
    const ruleFindings = deterministicValidation(document);
    const base = {
      id: randomUUID(),
      documentId: document.id,
      documentHash: hash,
      findings: ruleFindings,
      counts: counts(ruleFindings),
      createdAt: new Date().toISOString(),
      disclaimer,
    };
    try {
      const ai = await this.queueAi(document);
      const findings = [...ruleFindings, ...ai.findings];
      const report: DocumentValidationReport = {
        ...base,
        status: 'complete',
        aiStatus: 'completed',
        provider: ai.provider,
        model: ai.model,
        summary: ai.summary,
        findings,
        counts: counts(findings),
      };
      this.database.saveValidation(report);
      this.database.audit(actorId, document.id, 'validation.completed', { validationId: report.id, model: report.model, counts: report.counts });
      return report;
    } catch (error) {
      const aiError = error instanceof AiProviderError
        ? error
        : new AiProviderError(error instanceof Error ? error.message : 'AI təhlil zamanı naməlum xəta baş verdi.');
      const report: DocumentValidationReport = {
        ...base,
        status: 'incomplete',
        aiStatus: aiError.kind,
        summary: aiError.kind === 'unavailable'
          ? 'Avtomatik rekvizit yoxlaması tamamlandı. AI semantik və hüquqi təhlil üçün xidmət konfiqurasiyası tələb olunur.'
          : 'Avtomatik rekvizit yoxlaması tamamlandı. AI təhlili bu cəhddə tamamlanmadı.',
        error: aiError.message.slice(0, 600),
      };
      this.database.saveValidation(report);
      this.database.audit(actorId, document.id, 'validation.incomplete', { validationId: report.id, reason: aiError.kind });
      return report;
    }
  }
}
