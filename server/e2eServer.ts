import { createServer } from 'node:http';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { aiResult } from './tests/testUtils';
import { createRequestHandler } from './app';
import { BduDatabase } from './database';
import { ValidationService } from './validationService';

async function main() {
const filename = path.resolve('data/e2e-validation.sqlite');
for (const suffix of ['', '-wal', '-shm']) rmSync(`${filename}${suffix}`, { force: true });
const database = new BduDatabase(filename);
const aiServer = createServer((_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(aiResult([{
    title: 'AI: imza və qoşma insan tərəfindən yoxlanmalıdır',
    explanation: 'Mətn üzrə semantik ziddiyyət təsdiqlənməyib, lakin skan nüsxədəki imza və qoşma vizual təsdiq tələb edir.',
    section: 'İmza və qoşma bölməsi',
    recommendation: 'Orijinal imzanı və qoşma səhifələrini müqayisə edin.',
    severity: 'medium',
    classification: 'human_verification',
    category: 'mandatory',
    evidence: 'Sənədin son bölməsi',
  }], 'AI tərəfindən rekvizit, struktur və inzibati mətn yoxlaması tamamlandı').payload));
});
await new Promise<void>(resolve => aiServer.listen(4174, '127.0.0.1', resolve));
const aiConfig = { baseUrl: 'http://127.0.0.1:4174/v1', apiKey: 'e2e-contract-key', model: 'e2e-validation-model', timeoutMs: 3000 };
const validation = new ValidationService(database, aiConfig);
const server = createServer(createRequestHandler({ database, validation, aiConfig, staticDir: path.resolve('dist') }));
await new Promise<void>(resolve => server.listen(4173, '0.0.0.0', resolve));
console.log('Feature 1 E2E environment ready on http://127.0.0.1:4173');
const shutdown = async () => {
  await validation.idle();
  await new Promise<void>(resolve => server.close(() => resolve()));
  await new Promise<void>(resolve => aiServer.close(() => resolve()));
  database.close();
  for (const suffix of ['', '-wal', '-shm']) rmSync(`${filename}${suffix}`, { force: true });
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
}

void main();
