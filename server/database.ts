import Database from 'better-sqlite3';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import {
  initialPortalDocuments,
  portalUsers,
  type PortalDocument,
  type PortalUser,
} from '../src/portalData';
import type { DocumentValidationReport } from '../src/validation';

type UserRow = { user_json: string; password_hash?: string };
type DocumentRow = { document_json: string };
type ValidationRow = {
  id: string;
  document_id: string;
  document_hash: string;
  status: 'complete' | 'incomplete';
  report_json: string;
  provider: string | null;
  model: string | null;
  error: string | null;
  created_at: string;
};
type SessionRow = { token_hash: string; user_id: string; expires_at: number };

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, 'hex');
  return expectedBuffer.length === actual.length && timingSafeEqual(actual, expectedBuffer);
}

export function publicUser(user: PortalUser): PortalUser {
  const safe = { ...user };
  delete safe.password;
  return safe;
}

export class BduDatabase {
  readonly connection: Database.Database;

  constructor(filename: string) {
    if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
    this.connection = new Database(filename);
    this.connection.pragma('journal_mode = WAL');
    this.connection.pragma('foreign_keys = ON');
    this.migrate();
    this.seed();
  }

  private migrate() {
    this.connection.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        user_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        sender_id TEXT,
        department_id TEXT NOT NULL,
        document_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS documents_sender_idx ON documents(sender_id);
      CREATE INDEX IF NOT EXISTS documents_department_idx ON documents(department_id);
      CREATE TABLE IF NOT EXISTS validations (
        id TEXT PRIMARY KEY,
        document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        document_hash TEXT NOT NULL,
        status TEXT NOT NULL,
        report_json TEXT NOT NULL,
        provider TEXT,
        model TEXT,
        error TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS validations_document_idx ON validations(document_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS audit_log (
        id TEXT PRIMARY KEY,
        actor_id TEXT,
        document_id TEXT,
        action TEXT NOT NULL,
        details_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  private seed() {
    const insertUser = this.connection.prepare('INSERT OR IGNORE INTO users (id, username, password_hash, user_json) VALUES (?, ?, ?, ?)');
    const insertDocument = this.connection.prepare('INSERT OR IGNORE INTO documents (id, sender_id, department_id, document_json, updated_at) VALUES (?, ?, ?, ?, ?)');
    this.connection.transaction(() => {
      for (const user of portalUsers) {
        if (!user.password) throw new Error(`Missing seed password for ${user.username}`);
        insertUser.run(user.id, user.username, hashPassword(user.password), JSON.stringify(user));
      }
      for (const document of initialPortalDocuments) {
        insertDocument.run(document.id, document.senderId || null, document.departmentId, JSON.stringify(document), new Date().toISOString());
      }
    })();
  }

  close() {
    this.connection.close();
  }

  getUserByUsername(username: string) {
    const row = this.connection.prepare('SELECT user_json, password_hash FROM users WHERE username = ? COLLATE NOCASE').get(username) as UserRow | undefined;
    return row ? { user: JSON.parse(row.user_json) as PortalUser, passwordHash: row.password_hash! } : null;
  }

  getUserById(id: string) {
    const row = this.connection.prepare('SELECT user_json FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row ? JSON.parse(row.user_json) as PortalUser : null;
  }

  createSession(userId: string, remember: boolean) {
    const token = randomBytes(32).toString('base64url');
    const maxAge = remember ? 7 * 24 * 3600 : 12 * 3600;
    this.connection.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
      .run(hashToken(token), userId, Date.now() + maxAge * 1000, new Date().toISOString());
    return { token, maxAge };
  }

  getSessionUser(token?: string) {
    if (!token) return null;
    const row = this.connection.prepare('SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = ?').get(hashToken(token)) as SessionRow | undefined;
    if (!row) return null;
    if (row.expires_at <= Date.now()) {
      this.connection.prepare('DELETE FROM sessions WHERE token_hash = ?').run(row.token_hash);
      return null;
    }
    const user = this.getUserById(row.user_id);
    return user ? publicUser(user) : null;
  }

  deleteSession(token?: string) {
    if (token) this.connection.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
  }

  getDocument(id: string) {
    const row = this.connection.prepare('SELECT document_json FROM documents WHERE id = ?').get(id) as DocumentRow | undefined;
    return row ? JSON.parse(row.document_json) as PortalDocument : null;
  }

  listDocuments(user: PortalUser) {
    const rows = (user.role === 'head'
      ? this.connection.prepare('SELECT document_json FROM documents WHERE department_id = ? ORDER BY updated_at DESC').all(user.departmentId)
      : this.connection.prepare('SELECT document_json FROM documents WHERE sender_id = ? ORDER BY updated_at DESC').all(user.id)) as DocumentRow[];
    return rows.map(row => JSON.parse(row.document_json) as PortalDocument);
  }

  createDocument(document: PortalDocument) {
    const stored = { ...document };
    delete stored.validation;
    this.connection.prepare('INSERT INTO documents (id, sender_id, department_id, document_json, updated_at) VALUES (?, ?, ?, ?, ?)')
      .run(stored.id, stored.senderId || null, stored.departmentId, JSON.stringify(stored), new Date().toISOString());
    return stored;
  }

  updateDocument(document: PortalDocument) {
    const stored = { ...document };
    delete stored.validation;
    this.connection.prepare('UPDATE documents SET sender_id = ?, department_id = ?, document_json = ?, updated_at = ? WHERE id = ?')
      .run(stored.senderId || null, stored.departmentId, JSON.stringify(stored), new Date().toISOString(), stored.id);
    return stored;
  }

  saveValidation(report: DocumentValidationReport) {
    this.connection.prepare(`INSERT INTO validations
      (id, document_id, document_hash, status, report_json, provider, model, error, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(report.id, report.documentId, report.documentHash, report.status, JSON.stringify(report), report.provider || null, report.model || null, report.error || null, report.createdAt);
    return report;
  }

  latestValidation(documentId: string, documentHash?: string) {
    const row = (documentHash
      ? this.connection.prepare('SELECT * FROM validations WHERE document_id = ? AND document_hash = ? ORDER BY created_at DESC LIMIT 1').get(documentId, documentHash)
      : this.connection.prepare('SELECT * FROM validations WHERE document_id = ? ORDER BY created_at DESC LIMIT 1').get(documentId)) as ValidationRow | undefined;
    return row ? JSON.parse(row.report_json) as DocumentValidationReport : null;
  }

  audit(actorId: string | null, documentId: string | null, action: string, details: Record<string, unknown> = {}) {
    this.connection.prepare('INSERT INTO audit_log (id, actor_id, document_id, action, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), actorId, documentId, action, JSON.stringify(details), new Date().toISOString());
  }

  countRows(table: 'documents' | 'validations' | 'audit_log' | 'sessions') {
    const row = this.connection.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number };
    return row.count;
  }
}
