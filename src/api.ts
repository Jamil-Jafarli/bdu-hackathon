import type {
  PortalDecisionAction,
  PortalDocument,
  PortalUser,
} from './portalData';
import type { DocumentValidationReport } from './validation';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    credentials: 'same-origin',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new ApiError(payload.error || 'Serverlə əlaqə zamanı xəta baş verdi.', response.status);
  return payload as T;
}

export const portalApi = {
  async session() {
    return (await request<{ user: PortalUser }>('/api/auth/session')).user;
  },
  async login(username: string, password: string, remember: boolean) {
    return (await request<{ user: PortalUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, remember }),
    })).user;
  },
  async logout() {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },
  async documents() {
    return (await request<{ documents: PortalDocument[] }>('/api/documents')).documents;
  },
  async createDocument(templateId: string, values: Record<string, string>) {
    return (await request<{ document: PortalDocument }>('/api/documents', {
      method: 'POST',
      body: JSON.stringify({ templateId, values }),
    })).document;
  },
  async validation(documentId: string) {
    return (await request<{ validation: DocumentValidationReport }>(`/api/documents/${encodeURIComponent(documentId)}/validation`)).validation;
  },
  async validate(documentId: string, force = false) {
    return (await request<{ validation: DocumentValidationReport }>(`/api/documents/${encodeURIComponent(documentId)}/validation`, {
      method: 'POST',
      body: JSON.stringify({ force }),
    })).validation;
  },
  async action(documentId: string, input: { type: 'sign'; certificate: string } | { type: Exclude<PortalDecisionAction, 'approved'>; note: string } | { type: 'redirect'; departmentId: string }) {
    return (await request<{ document: PortalDocument }>(`/api/documents/${encodeURIComponent(documentId)}/actions`, {
      method: 'POST',
      body: JSON.stringify(input),
    })).document;
  },
};
