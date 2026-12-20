import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CheckCheck,
  ChevronRight,
  FileCheck2,
  Files,
  FileText,
  Gauge,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import PortalLogin from './PortalLogin';
import PortalEmployee from './PortalEmployee';
import PortalHead from './PortalHead';
import PortalDocumentModal from './PortalDocumentModal';
import {
  departmentName,
  formatPortalDate,
  type DocumentSignature,
  type PortalDecisionAction,
  type PortalDocument,
  type PortalSection,
  type PortalUser,
} from './portalData';
import './portal.css';
import { portalApi } from './api';
import type { DocumentValidationReport } from './validation';

export default function Portal() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [documents, setDocuments] = useState<PortalDocument[]>([]);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [section, setSection] = useState<PortalSection>('dashboard');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState('');
  const selectedDocument = documents.find(document => document.id === selectedId);

  useEffect(() => {
    let active = true;
    portalApi.session()
      .then(loggedUser => { if (active) setUser(loggedUser); })
      .catch(() => undefined)
      .finally(() => { if (active) setSessionLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) {
      setDocuments([]);
      return;
    }
    let active = true;
    setDocumentsLoading(true);
    portalApi.documents()
      .then(items => { if (active) setDocuments(items); })
      .catch(error => { if (active) setToast(error instanceof Error ? error.message : 'Sənədlər yüklənə bilmədi'); })
      .finally(() => { if (active) setDocumentsLoading(false); });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      portalApi.documents().then(setDocuments).catch(() => undefined);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const login = async (username: string, password: string, remember: boolean) => {
    const loggedUser = await portalApi.login(username, password, remember);
    setUser(loggedUser);
    setSection('dashboard');
    setSelectedId(null);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    window.scrollTo({ top: 0 });
  };

  const logout = async () => {
    await portalApi.logout().catch(() => undefined);
    setUser(null);
    setSelectedId(null);
    setSection('dashboard');
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    window.scrollTo({ top: 0 });
  };

  const navigate = (nextSection: PortalSection) => {
    setSection(nextSection);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const signDocument = async (documentId: string, signature: DocumentSignature) => {
    const updated = await portalApi.action(documentId, { type: 'sign', certificate: signature.certificate });
    setDocuments(previous => previous.map(document => document.id === documentId ? updated : document));
  };

  const decideDocument = async (documentId: string, action: Exclude<PortalDecisionAction, 'approved'>, note: string) => {
    const updated = await portalApi.action(documentId, { type: action, note });
    setDocuments(previous => previous.map(document => document.id === documentId ? updated : document));
    setToast(action === 'rejected' ? `${documentId} üzrə imtina qərarı müəllifə göndərildi` : `${documentId} düzəliş üçün müəllifə qaytarıldı`);
  };

  const redirectDocument = async (documentId: string, departmentId: string) => {
    const document = documents.find(candidate => candidate.id === documentId);
    const updated = await portalApi.action(documentId, { type: 'redirect', departmentId });
    setDocuments(previous => previous.map(candidate => candidate.id === documentId ? updated : candidate));
    setSelectedId(null);
    setToast(`${documentId} ${departmentName(departmentId)} ünvanına yönləndirildi${document?.senderId ? ' və müəllifə bildiriş göndərildi' : ''}`);
  };

  const updateValidation = (documentId: string, report: DocumentValidationReport) => {
    setDocuments(previous => previous.map(document => document.id === documentId ? { ...document, validation: report } : document));
  };

  if (sessionLoading) return <main className="portal-session-loading" role="status"><img src="/assets/bdu-logo.png" alt="BDU" /><span>Sessiya yoxlanılır...</span></main>;
  if (!user) return <PortalLogin onLogin={login} />;

  const departmentDocuments = user.role === 'head' ? documents.filter(document => document.departmentId === user.departmentId) : documents.filter(document => document.senderId === user.id);
  const pendingCount = departmentDocuments.filter(document => document.status === 'pending').length;
  const navigation = user.role === 'employee' ? [
    { id: 'dashboard' as PortalSection, label: 'İş masası', icon: LayoutDashboard },
    { id: 'exchange' as PortalSection, label: 'Sənəd mübadiləsi', icon: FileText, badge: 'AI' },
    { id: 'requests' as PortalSection, label: 'Göndərilən sənədlər', icon: Files, count: pendingCount },
  ] : [
    { id: 'dashboard' as PortalSection, label: 'İş masası', icon: LayoutDashboard },
    { id: 'incoming' as PortalSection, label: 'Gələn sənədlər', icon: Inbox, count: pendingCount },
    { id: 'sent' as PortalSection, label: 'Göndərilən sənədlər', icon: Send },
    { id: 'priorities' as PortalSection, label: 'AI prioritetlər', icon: Gauge, badge: 'AI' },
    { id: 'signed' as PortalSection, label: 'İmzalanan sənədlər', icon: FileCheck2 },
  ];
  const pageName = navigation.find(item => item.id === section)?.label || 'Portal';

  return (
    <div className="portal-app-shell">
      {mobileNavOpen && <button className="portal-nav-overlay" type="button" aria-label="Naviqasiyanı bağla" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`portal-sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}>
        <div className="portal-sidebar-brand"><img src="/assets/bdu-logo.png" alt="BDU" /><div><strong>BAKI DÖVLƏT<br />UNİVERSİTETİ</strong><span>SƏNƏD PORTALI</span></div><button type="button" aria-label="Menyunu bağla" onClick={() => setMobileNavOpen(false)}><X size={19} /></button></div>
        <div className="portal-sidebar-unit"><span><BriefcaseBusiness size={17} /></span><div><small>{user.role === 'head' ? 'Struktur rəhbəri' : 'Əməkdaş paneli'}</small><strong>{departmentName(user.departmentId)}</strong></div></div>
        <nav className="portal-sidebar-nav" aria-label="Portal naviqasiyası"><span>ƏSAS MENYU</span>{navigation.map(item => { const Icon = item.icon; return <button type="button" key={item.id} className={section === item.id ? 'active' : ''} onClick={() => navigate(item.id)}><Icon size={19} /><span>{item.label}</span>{item.badge && <i>{item.badge}<Sparkles size={8} /></i>}{item.count !== undefined && item.count > 0 && <b>{item.count}</b>}</button>; })}</nav>
        <div className="portal-sidebar-spacer" />
        <div className="portal-sidebar-trust"><ShieldCheck size={20} /><div><strong>Təhlükəsiz sənəd mübadiləsi</strong><span>BDU vahid identifikasiya sistemi</span></div></div>
        <div className="portal-sidebar-user"><span>{user.initials}</span><div><strong>{user.name}</strong><small>{user.title}</small></div><button type="button" title="Portalda çıxış" aria-label="Portalda çıxış" onClick={logout}><LogOut size={17} /></button></div>
        <div className="portal-sidebar-demo">DEMO MÜHİTİ · FİKTİV MƏLUMATLAR</div>
      </aside>

      <div className="portal-main">
        <header className="portal-topbar">
          <div className="portal-topbar-path"><button type="button" className="portal-mobile-menu" aria-label="Menyunu aç" onClick={() => setMobileNavOpen(true)}><Menu size={22} /></button><span>Korporativ portal</span><ChevronRight size={13} /><strong>{pageName}</strong></div>
          <div className="portal-topbar-actions"><span className="portal-online"><i /> Sistem aktivdir</span><div className="portal-notifications"><button type="button" aria-label="Bildirişlər" className={notificationsOpen ? 'active' : ''} onClick={() => setNotificationsOpen(previous => !previous)}><Bell size={19} />{pendingCount > 0 && <i>{pendingCount}</i>}</button>{notificationsOpen && <div className="portal-notification-popover"><header><strong>Bildirişlər</strong><span>{pendingCount} aktiv</span></header>{departmentDocuments.filter(document => document.status === 'pending').slice(0, 3).map(document => <button type="button" key={document.id} onClick={() => { setSelectedId(document.id); setNotificationsOpen(false); }}><span><FileText size={16} /></span><div><strong>{document.subject}</strong><small>{document.id} · {formatPortalDate(document.receivedAt, true)}</small></div><ChevronRight size={14} /></button>)}{!pendingCount && <div className="portal-notification-empty"><CheckCheck size={22} /> Yeni bildiriş yoxdur</div>}<button className="portal-notification-all" type="button" onClick={() => navigate(user.role === 'head' ? 'incoming' : 'requests')}>Bütün sənədlərə bax <ArrowRight size={14} /></button></div>}</div><span className="portal-topbar-separator" /><div className="portal-topbar-user"><span>{user.initials}</span><div><strong>{user.name}</strong><small>{user.role === 'head' ? 'Struktur rəhbəri' : user.title}</small></div></div><button className="portal-topbar-logout" type="button" onClick={logout} title="Çıxış" aria-label="Çıxış"><LogOut size={18} /></button></div>
        </header>

        <main className="portal-content">
          {documentsLoading && <div className="portal-data-loading" role="status">Sənədlər və AI yoxlama nəticələri yüklənir...</div>}
          {user.role === 'employee' ? <PortalEmployee user={user} documents={documents} section={section} onSectionChange={navigate} onCreate={async (templateId, values) => { const request = await portalApi.createDocument(templateId, values); setDocuments(previous => [request, ...previous]); setToast(`${request.id} ${departmentName(request.departmentId)} ünvanına göndərildi`); return request; }} onSelect={setSelectedId} /> : <PortalHead user={user} documents={documents} section={section} onSectionChange={navigate} onSelect={setSelectedId} onNotify={setToast} />}
          <footer className="portal-content-footer"><span>© 2026 Bakı Dövlət Universiteti · Korporativ Sənəd Portalı</span><span>Hakaton prototipi <i /> <a href="/">Tələbə LMS-i <Send size={10} /></a></span></footer>
        </main>
      </div>

      {selectedDocument && <PortalDocumentModal document={selectedDocument} user={user} onClose={() => setSelectedId(null)} onSigned={signDocument} onDecision={decideDocument} onRedirect={redirectDocument} onValidation={updateValidation} onNotify={setToast} />}
      {toast && <div className="portal-toast" role="status"><CheckCheck size={18} />{toast}<button type="button" aria-label="Bildirişi bağla" onClick={() => setToast('')}><X size={14} /></button></div>}
    </div>
  );
}
