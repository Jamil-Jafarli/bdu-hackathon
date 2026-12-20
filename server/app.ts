import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import {
  createEmployeeRequest,
  portalDepartments,
  type DocumentSignature,
  type PortalDocument,
  type PortalUser,
} from '../src/portalData';
import { isAiConfigured, type AiProviderConfig } from './aiProvider';
import { BduDatabase, publicUser, verifyPassword } from './database';
import type { ValidationService } from './validationService';

type AppOptions = {
  database: BduDatabase;
  validation: ValidationService;
  aiConfig: AiProviderConfig;
  staticDir?: string;
};

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function parseCookies(header?: string) {
  return Object.fromEntries((header || '').split(';').map(part => part.trim()).filter(Boolean).map(part => {
    const separator = part.indexOf('=');
    return separator < 0 ? [part, ''] : [part.slice(0, separator), decodeURIComponent(part.slice(separator + 1))];
  }));
}

async function body(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 1024 * 1024) throw new HttpError(413, 'Sorğunun həcmi icazə verilən həddi keçir.');
    chunks.push(buffer);
  }
  if (!chunks.length) return {} as Record<string, unknown>;
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
  } catch {
    throw new HttpError(400, 'JSON sorğu formatı yanlışdır.');
  }
}

function canRead(user: PortalUser, document: PortalDocument) {
  return user.role === 'head' ? document.departmentId === user.departmentId : document.senderId === user.id;
}

function cleanText(value: unknown, maxLength = 5000) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

export function createRequestHandler(options: AppOptions) {
  const { database, validation } = options;
  const withValidation = (document: PortalDocument): PortalDocument => {
    const report = validation.latest(document);
    return report ? { ...document, validation: report } : document;
  };
  const accessibleDocument = (user: PortalUser, id: string) => {
    const document = database.getDocument(id);
    if (!document || !canRead(user, document)) throw new HttpError(404, 'Sənəd tapılmadı.');
    return document;
  };

  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    const send = (status: number, payload: unknown, headers: Record<string, string> = {}) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
      res.end(JSON.stringify(payload));
    };
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      const pathname = url.pathname;
      const method = req.method || 'GET';
      if (pathname === '/api/health' && method === 'GET') {
        return send(200, { ok: true, aiConfigured: isAiConfigured(options.aiConfig) });
      }
      if (pathname.startsWith('/api/')) {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies.bdu_session;
        const user = database.getSessionUser(token);
        const requireUser = () => {
          if (!user) throw new HttpError(401, 'Sessiya etibarsızdır. Yenidən daxil olun.');
          return user;
        };

        if (pathname === '/api/auth/login' && method === 'POST') {
          const input = await body(req);
          const username = cleanText(input.username, 100).toLocaleLowerCase('az-AZ');
          const password = typeof input.password === 'string' ? input.password : '';
          const account = database.getUserByUsername(username);
          if (!account || !verifyPassword(password, account.passwordHash)) throw new HttpError(401, 'İstifadəçi adı və ya şifrə yanlışdır.');
          const session = database.createSession(account.user.id, input.remember === true);
          const forwardedProtocol = req.headers['x-forwarded-proto'];
          const secure = process.env.COOKIE_SECURE === 'true' || forwardedProtocol === 'https' ? '; Secure' : '';
          database.audit(account.user.id, null, 'auth.login');
          return send(200, { user: publicUser(account.user) }, {
            'Set-Cookie': `bdu_session=${encodeURIComponent(session.token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${session.maxAge}${secure}`,
          });
        }
        if (pathname === '/api/auth/session' && method === 'GET') {
          return send(200, { user: requireUser() });
        }
        if (pathname === '/api/auth/logout' && method === 'POST') {
          database.deleteSession(token);
          return send(200, { ok: true }, { 'Set-Cookie': 'bdu_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
        }
        if (pathname === '/api/documents' && method === 'GET') {
          const currentUser = requireUser();
          const documents = database.listDocuments(currentUser);
          if (currentUser.role === 'head') {
            for (const document of documents) void validation.ensure(document, currentUser.id).catch(() => undefined);
          }
          return send(200, { documents: documents.map(withValidation) });
        }
        if (pathname === '/api/documents' && method === 'POST') {
          const currentUser = requireUser();
          if (currentUser.role !== 'employee') throw new HttpError(403, 'Bu əməliyyat yalnız əməkdaş müraciəti üçün mümkündür.');
          const input = await body(req);
          const templateId = cleanText(input.templateId, 100);
          const template = (await import('../src/portalData')).employeeTemplates.find(candidate => candidate.id === templateId);
          if (!template) throw new HttpError(400, 'Sənəd şablonu seçilməyib.');
          const values = input.values && typeof input.values === 'object' && !Array.isArray(input.values) ? input.values as Record<string, unknown> : {};
          const normalizedValues = Object.fromEntries(template.fields.map(field => [field.key, cleanText(values[field.key], 10000)]));
          const missing = template.fields.find(field => field.required && (!normalizedValues[field.key] || (field.type === 'number' && Number(normalizedValues[field.key]) <= 0)));
          if (missing) throw new HttpError(400, `${missing.label} sahəsi mütləqdir.`);
          if (normalizedValues.startDate && normalizedValues.endDate && normalizedValues.endDate < normalizedValues.startDate) throw new HttpError(400, 'Bitmə tarixi başlanma tarixindən əvvəl ola bilməz.');
          const document = createEmployeeRequest(template, normalizedValues, currentUser, 0);
          document.id = `EMP-${new Date().getFullYear()}-${randomUUID()}`;
          database.createDocument(document);
          database.audit(currentUser.id, document.id, 'document.created', { templateId });
          return send(201, { document });
        }

        const validationMatch = pathname.match(/^\/api\/documents\/([^/]+)\/validation$/);
        if (validationMatch && method === 'GET') {
          const currentUser = requireUser();
          const document = accessibleDocument(currentUser, decodeURIComponent(validationMatch[1]));
          const report = validation.latest(document);
          if (!report) throw new HttpError(404, 'Bu sənəd üçün cari yoxlama hesabatı hələ hazır deyil.');
          return send(200, { validation: report });
        }
        if (validationMatch && method === 'POST') {
          const currentUser = requireUser();
          if (currentUser.role !== 'head') throw new HttpError(403, 'AI yoxlamasını yalnız məsul struktur başlada bilər.');
          const document = accessibleDocument(currentUser, decodeURIComponent(validationMatch[1]));
          const input = await body(req);
          const report = await validation.ensure(document, currentUser.id, input.force === true);
          return send(200, { validation: report });
        }

        const documentMatch = pathname.match(/^\/api\/documents\/([^/]+)$/);
        if (documentMatch && method === 'GET') {
          const currentUser = requireUser();
          return send(200, { document: withValidation(accessibleDocument(currentUser, decodeURIComponent(documentMatch[1]))) });
        }

        const actionMatch = pathname.match(/^\/api\/documents\/([^/]+)\/actions$/);
        if (actionMatch && method === 'POST') {
          const currentUser = requireUser();
          if (currentUser.role !== 'head') throw new HttpError(403, 'Sənəd üzrə qərar yalnız məsul struktur rəhbəri tərəfindən verilə bilər.');
          const document = accessibleDocument(currentUser, decodeURIComponent(actionMatch[1]));
          const input = await body(req);
          const type = cleanText(input.type, 50);
          if (type === 'sign') {
            if (document.status !== 'pending') throw new HttpError(409, 'Yalnız icra gözləyən sənəd təsdiqlənə bilər.');
            const signature: DocumentSignature = {
              signerId: currentUser.id,
              signerName: currentUser.name,
              signerTitle: currentUser.title,
              signedAt: new Date().toISOString(),
              certificate: cleanText(input.certificate, 100) || `ASAN-${randomUUID()}`,
              method: 'Asan İmza',
            };
            document.status = 'signed';
            document.signature = signature;
            document.decision = { action: 'approved', decidedBy: currentUser.id, deciderName: currentUser.name, decidedAt: signature.signedAt, note: 'Sənəd yoxlanıldı, viza qoyuldu və Asan İmza ilə təsdiqləndi.' };
          } else if (type === 'rejected' || type === 'returned') {
            if (document.status !== 'pending') throw new HttpError(409, 'Bu sənəd üzrə qərar artıq verilib.');
            const note = cleanText(input.note, 3000);
            if (note.length < 3) throw new HttpError(400, 'Qərarın əsaslandırılması mütləqdir.');
            document.status = type;
            document.decision = { action: type, decidedBy: currentUser.id, deciderName: currentUser.name, decidedAt: new Date().toISOString(), note };
          } else if (type === 'redirect') {
            const departmentId = cleanText(input.departmentId, 100);
            if (!portalDepartments.some(department => department.id === departmentId)) throw new HttpError(400, 'İcraçı struktur yanlışdır.');
            document.previousDepartmentId = document.departmentId;
            document.departmentId = departmentId;
          } else {
            throw new HttpError(400, 'Naməlum sənəd əməliyyatı.');
          }
          database.updateDocument(document);
          database.audit(currentUser.id, document.id, `document.${type}`, type === 'redirect' ? { departmentId: document.departmentId } : {});
          return send(200, { document: withValidation(document) });
        }
        throw new HttpError(404, 'API ünvanı tapılmadı.');
      }

      if (options.staticDir && (method === 'GET' || method === 'HEAD')) {
        const root = path.resolve(options.staticDir);
        const requested = decodeURIComponent(pathname);
        const candidate = path.resolve(root, `.${requested}`);
        if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) throw new HttpError(403, 'Yol qadağandır.');
        const file = existsSync(candidate) && statSync(candidate).isFile() ? candidate : path.join(root, 'index.html');
        const extension = path.extname(file);
        const contentTypes: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json' };
        res.statusCode = 200;
        res.setHeader('Content-Type', contentTypes[extension] || 'application/octet-stream');
        if (method === 'HEAD') return res.end();
        return res.end(readFileSync(file));
      }
      throw new HttpError(404, 'Səhifə tapılmadı.');
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status >= 500) console.error('Request failed', error instanceof Error ? error.message : error);
      send(status, { error: error instanceof HttpError ? error.message : 'Daxili server xətası baş verdi.' });
    }
  };
}
