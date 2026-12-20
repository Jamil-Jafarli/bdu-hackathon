import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { rmSync } from 'node:fs';
import { initialPortalDocuments, type PortalDocument } from '../../src/portalData';
import { deterministicValidation } from '../validationRules';
import { sanitizeAiFindings } from '../aiProvider';
import { BduDatabase } from '../database';
import { ValidationService } from '../validationService';
import { aiResult, createHarness, waitFor } from './testUtils';

test('mandatory and structural checks identify confirmed errors without declaring legal invalidity', () => {
  const document: PortalDocument = {
    ...initialPortalDocuments[1],
    subject: '',
    content: 'Əlavə sənəd təqdim olunub.',
    attachments: [],
  };
  const findings = deterministicValidation(document);
  assert.ok(findings.some(finding => finding.id === 'mandatory-title' && finding.classification === 'confirmed_error'));
  assert.ok(findings.some(finding => finding.id === 'official-date'));
  assert.ok(findings.some(finding => finding.id === 'official-registration'));
  assert.ok(findings.some(finding => finding.id === 'referenced-attachments'));
  assert.ok(findings.every(finding => finding.recommendation && finding.section && finding.severity));
  assert.equal('legallyInvalid' in findings[0], false);
});

test('unconfigured AI produces an honest incomplete report and persists deterministic findings', async t => {
  const harness = await createHarness();
  t.after(harness.close);
  const document = harness.database.getDocument('DOC-2026-1050')!;
  const originalStatus = document.status;
  const report = await harness.validation.ensure(document, 'head-nigar');
  assert.equal(report.status, 'incomplete');
  assert.equal(report.aiStatus, 'unavailable');
  assert.ok(report.findings.length > 0);
  assert.ok(report.error?.includes('konfiqurasiya'));
  assert.equal(harness.database.getDocument(document.id)?.status, originalStatus);
  assert.equal(harness.database.latestValidation(document.id, report.documentHash)?.id, report.id);
});

test('AI contract returns a complete persisted report with classifications and recommendations', async t => {
  const harness = await createHarness(() => aiResult([{
    title: 'Qoşmanın imza sahəsi yoxlanmalıdır',
    explanation: 'Skan nüsxənin son səhifəsində imza aydın görünmür.',
    section: 'Son səhifə',
    recommendation: 'Orijinal nüsxə ilə imzanı vizual müqayisə edin.',
    severity: 'medium',
    classification: 'human_verification',
    category: 'mandatory',
    evidence: 'Qoşma 1, son səhifə',
  }], 'AI semantik yoxlama tamamlandı'));
  t.after(harness.close);
  const cookie = await harness.login('rehber', 'Rehber2026!');
  const response = await harness.request('/api/documents/DOC-2026-1050/validation', cookie, { method: 'POST', body: '{}' });
  assert.equal(response.status, 200);
  assert.equal(response.body.validation.status, 'complete');
  assert.equal(response.body.validation.aiStatus, 'completed');
  assert.equal(response.body.validation.model, 'contract-test-model');
  assert.ok(response.body.validation.findings.some((finding: { source: string }) => finding.source === 'rule'));
  assert.ok(response.body.validation.findings.some((finding: { source: string; section: string }) => finding.source === 'ai' && finding.section === 'Son səhifə'));
  assert.equal(harness.aiCalls.length, 1);
  const requestBody = harness.aiCalls[0] as { model?: string; messages?: { content: string }[] };
  assert.equal(requestBody.model, 'contract-test-model');
  assert.ok(requestBody.messages?.some(message => message.content.includes('DOC-2026-1050')));
});

test('recipient document list automatically starts validation without a manual button', async t => {
  const harness = await createHarness(() => aiResult());
  t.after(harness.close);
  const cookie = await harness.login('rehber', 'Rehber2026!');
  const first = await harness.request('/api/documents', cookie);
  assert.equal(first.status, 200);
  await waitFor(() => Boolean(harness.database.latestValidation('DOC-2026-1050')) && harness.aiCalls.length > 0);
  const second = await harness.request('/api/documents', cookie);
  const document = second.body.documents.find((candidate: PortalDocument) => candidate.id === 'DOC-2026-1050');
  assert.equal(document.validation.status, 'complete');
  assert.ok(harness.aiCalls.length > 0);
});

test('backend denies cross-department and cross-sender document access', async t => {
  const harness = await createHarness(() => aiResult());
  t.after(harness.close);
  const finance = await harness.login('maliyye.rehber', 'Maliyye2026!');
  const employee = await harness.login('emekdas', 'Emekdas2026!');
  const foreignDocument = await harness.request('/api/documents/DOC-2026-1050', finance);
  assert.equal(foreignDocument.status, 404);
  const privateDocument = await harness.request('/api/documents/DOC-2026-1044', employee);
  assert.equal(privateDocument.status, 200);
  const otherDepartmentDocument = await harness.request('/api/documents/DOC-2026-1050', employee);
  assert.equal(otherDepartmentDocument.status, 404);
  const employeeValidation = await harness.request('/api/documents/DOC-2026-1044/validation', employee, { method: 'POST', body: '{}' });
  assert.equal(employeeValidation.status, 403);
  const head = await harness.login('rehber', 'Rehber2026!');
  const foreignValidation = await harness.request('/api/documents/DOC-2026-1044/validation', head, { method: 'POST', body: '{}' });
  assert.equal(foreignValidation.status, 404);
});

test('authorized sender can read the recipient report but cannot rerun it', async t => {
  const harness = await createHarness(() => aiResult());
  t.after(harness.close);
  const head = await harness.login('rehber', 'Rehber2026!');
  const created = await harness.request('/api/documents/DOC-2026-1051/validation', head, { method: 'POST', body: '{}' });
  assert.equal(created.status, 200);
  const employee = await harness.login('emekdas', 'Emekdas2026!');
  const read = await harness.request('/api/documents/DOC-2026-1051/validation', employee);
  assert.equal(read.status, 200);
  assert.equal(read.body.validation.id, created.body.validation.id);
  const rerun = await harness.request('/api/documents/DOC-2026-1051/validation', employee, { method: 'POST', body: '{"force":true}' });
  assert.equal(rerun.status, 403);
});

test('validation survives a database restart', async t => {
  const directory = resolve(`data/test-${randomUUID()}`);
  const filename = `${directory}/validation.sqlite`;
  const harness = await createHarness(undefined, filename);
  const document = harness.database.getDocument('DOC-2026-1050')!;
  const report = await harness.validation.ensure(document, 'head-nigar');
  await harness.close();
  const reopened = new BduDatabase(filename);
  t.after(() => {
    reopened.close();
    rmSync(directory, { recursive: true, force: true });
  });
  assert.equal(reopened.latestValidation(document.id, report.documentHash)?.id, report.id);
  assert.equal(reopened.countRows('validations'), 1);
});

test('concurrent validation requests share one AI operation', async t => {
  const harness = await createHarness(async () => {
    await new Promise(resolveDelay => setTimeout(resolveDelay, 60));
    return aiResult();
  });
  t.after(harness.close);
  const cookie = await harness.login('rehber', 'Rehber2026!');
  const responses = await Promise.all(Array.from({ length: 5 }, () => harness.request('/api/documents/DOC-2026-1050/validation', cookie, { method: 'POST', body: '{}' })));
  assert.ok(responses.every(response => response.status === 200));
  assert.equal(new Set(responses.map(response => response.body.validation.id)).size, 1);
  assert.equal(harness.aiCalls.length, 1);
});

test('provider failure is recoverable on forced retry and keeps both audit reports', async t => {
  const harness = await createHarness((_body, call) => call === 1 ? { status: 500, payload: { error: 'temporary failure' } } : aiResult());
  t.after(harness.close);
  const cookie = await harness.login('rehber', 'Rehber2026!');
  const first = await harness.request('/api/documents/DOC-2026-1050/validation', cookie, { method: 'POST', body: '{}' });
  assert.equal(first.body.validation.status, 'incomplete');
  assert.equal(first.body.validation.aiStatus, 'failed');
  const second = await harness.request('/api/documents/DOC-2026-1050/validation', cookie, { method: 'POST', body: '{"force":true}' });
  assert.equal(second.body.validation.status, 'complete');
  assert.equal(harness.database.countRows('validations'), 2);
  assert.ok(harness.database.countRows('audit_log') >= 3);
});

test('invalid AI classifications degrade to human verification', () => {
  const findings = sanitizeAiFindings([{
    title: 'Hüquqi qərar',
    explanation: 'Model qəti nəticə yazıb.',
    recommendation: 'İnsan yoxlaması aparılmalıdır.',
    severity: 'extreme',
    classification: 'legally_invalid',
    category: 'unknown',
  }]);
  assert.equal(findings[0].classification, 'human_verification');
  assert.equal(findings[0].severity, 'medium');
  assert.equal(findings[0].category, 'legal');
});

test('authentication, document creation, decision persistence and sender visibility regressions', async t => {
  const harness = await createHarness(() => aiResult());
  t.after(harness.close);
  const invalid = await harness.request('/api/auth/login', '', { method: 'POST', body: JSON.stringify({ username: 'emekdas', password: 'wrong' }) });
  assert.equal(invalid.status, 401);
  const employee = await harness.login('emekdas', 'Emekdas2026!');
  const session = await harness.request('/api/auth/session', employee);
  assert.equal(session.status, 200);
  assert.equal(session.body.user.password, undefined);
  const created = await harness.request('/api/documents', employee, {
    method: 'POST',
    body: JSON.stringify({ templateId: 'work-certificate', values: { recipient: 'YuniBank ASC', purpose: 'Bank xidməti üçün', language: 'Azərbaycan dili', copies: '1', note: '' } }),
  });
  assert.equal(created.status, 201);
  assert.ok(created.body.document.id);
  assert.equal(created.body.document.senderId, 'emp-rasad');
  const documentId = created.body.document.id;
  const head = await harness.login('rehber', 'Rehber2026!');
  const incoming = await harness.request('/api/documents', head);
  assert.ok(incoming.body.documents.some((document: PortalDocument) => document.id === documentId));
  const rejected = await harness.request(`/api/documents/${documentId}/actions`, head, { method: 'POST', body: JSON.stringify({ type: 'rejected', note: 'Qoşma sənəd təsdiqlənməlidir.' }) });
  assert.equal(rejected.status, 200);
  const ownDocuments = await harness.request('/api/documents', employee);
  assert.equal(ownDocuments.body.documents.find((document: PortalDocument) => document.id === documentId).status, 'rejected');
  assert.equal(harness.database.getDocument(documentId)?.decision?.note, 'Qoşma sənəd təsdiqlənməlidir.');
  await harness.request('/api/auth/logout', employee, { method: 'POST', body: '{}' });
  const expired = await harness.request('/api/auth/session', employee);
  assert.equal(expired.status, 401);
});

test('stale unavailable report is automatically replaced when AI becomes configured', async t => {
  const harness = await createHarness(() => aiResult([], 'Groq yenidən aktivdir'));
  t.after(harness.close);
  const document = harness.database.getDocument('DOC-2026-1051')!;
  const unavailableService = new ValidationService(harness.database, {});
  const stale = await unavailableService.ensure(document, 'head-nigar');
  assert.equal(stale.aiStatus, 'unavailable');
  const refreshed = await harness.validation.ensure(document, 'head-nigar');
  assert.equal(refreshed.status, 'complete');
  assert.equal(refreshed.aiStatus, 'completed');
  assert.notEqual(refreshed.id, stale.id);
  assert.equal(refreshed.summary, 'Groq yenidən aktivdir');
  assert.equal(harness.aiCalls.length, 1);
});

test('invalid JSON response retries with stricter JSON-only request', async t => {
  const harness = await createHarness((_body, call) => call === 1
    ? { status: 400, payload: { error: { code: 'json_validate_failed', message: 'invalid JSON' } } }
    : aiResult([], 'JSON bərpa olundu'));
  t.after(harness.close);
  const document = harness.database.getDocument('DOC-2026-1051')!;
  const report = await harness.validation.ensure(document, 'head-nigar');
  assert.equal(report.status, 'complete');
  assert.equal(report.summary, 'JSON bərpa olundu');
  assert.equal(harness.aiCalls.length, 2);
  assert.equal(harness.aiCalls[0].response_format !== undefined, true);
  assert.equal(harness.aiCalls[1].response_format, undefined);
});

test('rate-limited AI request waits and retries successfully', async t => {
  const harness = await createHarness((_body, call) => call === 1
    ? { status: 429, payload: { error: { message: 'Rate limit. Please try again in 0.01s.' } } }
    : aiResult([], 'Rate limit bərpa olundu'));
  t.after(harness.close);
  const document = harness.database.getDocument('DOC-2026-1051')!;
  const report = await harness.validation.ensure(document, 'head-nigar');
  assert.equal(report.status, 'complete');
  assert.equal(report.summary, 'Rate limit bərpa olundu');
  assert.equal(harness.aiCalls.length, 2);
});
