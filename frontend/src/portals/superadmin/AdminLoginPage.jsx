import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Mail } from 'lucide-react';
import { authApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import SpeakButton from '../../components/common/SpeakButton';

export default function AdminLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginSuccess } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.loginAdmin({ identifier, password });
      loginSuccess(data);
      toast.success('Welcome to Super Admin Portal');
      navigate('/admin/dashboard');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid Super Admin credentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-700/60 bg-white p-6 sm:p-8 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-2">
          <LanguageSwitcher />
          <SpeakButton text={t('adminLoginVoiceHelp')} />
        </div>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-800 text-white shadow-md">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{t('appName')}</h1>
          <p className="mt-1 text-sm font-semibold text-brand-700">{t('adminLoginTitle')}</p>
          <p className="mt-0.5 text-xs text-slate-500">{t('adminLoginSub')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">{t('emailOrPhoneLabel')}</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-5 w-5 text-brand-600" />
              <input
                type="text"
                required
                className="input-field py-2.5 pl-11 text-base"
                placeholder="admin@nissialuminium.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">{t('passwordLabel')}</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-5 w-5 text-brand-600" />
              <input
                type="password"
                required
                className="input-field py-2.5 pl-11 text-base"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base font-bold">
            {loading ? t('signingIn') : t('signIn')}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
          Are you a shop owner?{' '}
          <Link to="/shop/login" className="font-semibold text-brand-700 hover:underline">
            Go to Shop Owner Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
