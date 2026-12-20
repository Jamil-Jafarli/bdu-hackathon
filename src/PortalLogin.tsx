import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { portalUsers, type PortalUser } from './portalData';

export default function PortalLogin({ onLogin }: { onLogin: (username: string, password: string, remember: boolean) => Promise<void> }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const selectAccount = (user: PortalUser) => {
    setUsername(user.username);
    setPassword(user.password || '');
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await onLogin(username.trim().toLocaleLowerCase('az-AZ'), password, remember);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Portala daxil olmaq mümkün olmadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="portal-login">
      <section className="portal-login-story">
        <div className="portal-login-brand"><img src="/assets/bdu-logo.png" alt="Bakı Dövlət Universiteti" /><div><strong>BAKI DÖVLƏT<br />UNİVERSİTETİ</strong><span>KORPORATİV SƏNƏD PORTALI</span></div></div>
        <div className="portal-story-content">
          <span className="portal-demo-label"><Sparkles size={13} /> Süni intellekt dəstəkli iş mühiti</span>
          <h1>Hər sənəd,<br /><em>düzgün ünvanında.</em></h1>
          <p>Əməkdaşlar və struktur rəhbərləri üçün vahid, şəffaf və ağıllı sənəd mübadiləsi.</p>
          <div className="portal-story-features">
            <div><span><FileText size={21} /></span><div><strong>Rəqəmsal müraciətlər</strong><p>Hazır formaları doldurun və birbaşa müvafiq struktura göndərin.</p></div></div>
            <div><span><Bot size={21} /></span><div><strong>AI xülasə və prioritet</strong><p>Sənədin mahiyyətini saniyələr içində anlayın, vacib işləri önə çıxarın.</p></div></div>
            <div><span><FileCheck2 size={21} /></span><div><strong>Asan İmza ilə təsdiq</strong><p>Sənədləri mobil təsdiq kodu ilə təhlükəsiz şəkildə imzalayın.</p></div></div>
          </div>
        </div>
        <div className="portal-story-art" aria-hidden="true"><span /><span /><span /><div><FileCheck2 size={88} strokeWidth={0.7} /></div></div>
        <div className="portal-login-story-foot"><ShieldCheck size={16} /><span>Vahid universitet identifikasiyası</span><i />Hakaton prototipi</div>
      </section>

      <section className="portal-login-access">
        <div className="portal-login-access-top"><a href="/"><ArrowLeft size={15} /> Tələbə LMS-inə qayıt</a><span>AZ <ChevronRight size={12} /></span></div>
        <div className="portal-login-form-wrap">
          <div className="portal-mobile-login-brand"><img src="/assets/bdu-logo.png" alt="BDU" /><strong>BDU <span>Sənəd Portalı</span></strong></div>
          <span className="portal-login-eyebrow">KORPORATİV GİRİŞ</span>
          <h2>Xoş gəldiniz</h2>
          <p className="portal-login-intro">Davam etmək üçün hesab məlumatlarınızı daxil edin.</p>
          <form onSubmit={submit} className="portal-login-form">
            <label><span>İstifadəçi adı</span><div className="portal-login-input"><UserRound size={18} /><input value={username} onChange={event => { setUsername(event.target.value); setError(''); }} placeholder="İstifadəçi adınızı yazın" autoComplete="username" autoFocus /></div></label>
            <label><span>Şifrə</span><div className="portal-login-input"><LockKeyhole size={18} /><input value={password} onChange={event => { setPassword(event.target.value); setError(''); }} type={showPassword ? 'text' : 'password'} placeholder="Şifrənizi yazın" autoComplete="current-password" /><button type="button" aria-label={showPassword ? 'Şifrəni gizlət' : 'Şifrəni göstər'} onClick={() => setShowPassword(previous => !previous)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <div className="portal-login-options"><label><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} /><span>{remember && <CheckCircle2 size={13} />}</span>Məni yadda saxla</label><button type="button" onClick={() => setError('Demo girişi üçün aşağıdakı hazır hesablardan istifadə edin.')}>Şifrəni unutmusunuz?</button></div>
            {error && <div className="portal-login-error" role="alert">{error}</div>}
            <button className="portal-login-submit" type="submit" disabled={loading || !username.trim() || !password}>{loading ? 'Hesab yoxlanılır...' : 'Portala daxil ol'}<ArrowRight size={18} /></button>
          </form>

          <div className="portal-demo-accounts">
            <div className="portal-demo-accounts-heading"><span><KeyRound size={15} /> Sınaq hesabları</span><small>Seçin və daxil olun</small></div>
            <p>Hesaba kliklədikdə giriş məlumatları avtomatik doldurulur.</p>
            <div className="portal-demo-account-grid">
              {portalUsers.map(user => (
                <button type="button" key={user.id} onClick={() => selectAccount(user)} className={username === user.username ? 'selected' : ''}>
                  <span className={`portal-demo-account-icon ${user.role}`}>{user.role === 'head' ? <BriefcaseBusiness size={19} /> : <UserRound size={19} />}</span>
                  <span><strong>{user.role === 'head' ? 'Struktur rəhbəri' : 'Əməkdaş'}</strong><small>{user.username}</small></span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          </div>
          <div className="portal-login-security"><ShieldCheck size={14} /> Demo mühitində yalnız fiktiv məlumatlardan istifadə olunur.</div>
        </div>
        <div className="portal-login-copyright">© 2026 Bakı Dövlət Universiteti <span>·</span> BDU Hakaton</div>
      </section>
    </main>
  );
}
