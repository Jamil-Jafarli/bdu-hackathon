import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { BduDatabase } from '../database';
import { createRequestHandler } from '../app';
import { ValidationService } from '../validationService';
import type { AiProviderConfig } from '../aiProvider';

export type AiResponder = (body: Record<string, unknown>, call: number) => { status?: number; payload: unknown } | Promise<{ status?: number; payload: unknown }>;

export function aiResult(findings: unknown[] = [], summary = 'AI yoxlama tamamlandı') {
  return {
    status: 200,
    payload: { choices: [{ message: { content: JSON.stringify({ summary, findings }) } }] },
  };
}

export async function createHarness(responder?: AiResponder, databasePath = ':memory:') {
  const database = new BduDatabase(databasePath);
  const aiCalls: Record<string, unknown>[] = [];
  let aiServer: Server | undefined;
  const aiConfig: AiProviderConfig = {};
  if (responder) {
    aiServer = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const requestBody = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
      aiCalls.push(requestBody);
      const result = await responder(requestBody, aiCalls.length);
      res.statusCode = result.status || 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result.payload));
    });
    await new Promise<void>(resolve => aiServer!.listen(0, '127.0.0.1', resolve));
    aiConfig.baseUrl = `http://127.0.0.1:${(aiServer.address() as AddressInfo).port}/v1`;
    aiConfig.model = 'contract-test-model';
    aiConfig.apiKey = 'contract-test-key';
    aiConfig.timeoutMs = 3000;
  }
  const validation = new ValidationService(database, aiConfig);
  const handler = createRequestHandler({ database, validation, aiConfig });
  const server = createServer(handler);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const request = async (path: string, cookie = '', init: RequestInit = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...init.headers },
    });
    const payload = await response.json().catch(() => ({}));
    return { status: response.status, body: payload, cookie: response.headers.get('set-cookie')?.split(';')[0] || '' };
  };
  const login = async (username: string, password: string) => {
    const response = await request('/api/auth/login', '', { method: 'POST', body: JSON.stringify({ username, password, remember: true }) });
    if (response.status !== 200) throw new Error(`Login failed: ${JSON.stringify(response.body)}`);
    return response.cookie;
  };
  const close = async () => {
    await validation.idle();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (aiServer) await new Promise<void>((resolve, reject) => aiServer!.close(error => error ? reject(error) : resolve()));
    database.close();
  };
  return { database, validation, aiConfig, aiCalls, request, login, close };
}

export async function waitFor(check: () => boolean, timeoutMs = 4000) {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error('Timed out waiting for condition');
    await new Promise(resolve => setTimeout(resolve, 25));
  }
}
