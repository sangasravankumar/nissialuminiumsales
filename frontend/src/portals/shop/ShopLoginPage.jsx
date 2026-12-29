import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Phone, Lock, X } from 'lucide-react';
import { authApi } from '../../api/services';
import { extractErrorMessage } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import SpeakButton from '../../components/common/SpeakButton';

export default function ShopLoginPage() {
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [forgotMobile, setForgotMobile] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const { loginSuccess } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.loginShop({ mobile, password });
      loginSuccess(data);
      if (data.mustChangePassword) {
        toast.success('Please set a new password to continue');
        navigate('/shop/change-password');
      } else {
        toast.success(`Welcome back, ${data.fullName}`);
        navigate('/shop/dashboard');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid mobile number or password'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const msg = await authApi.forgotShopPassword({ mobile: forgotMobile });
      toast.success(msg);
      setShowForgot(false);
      setForgotMobile('');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit request'));
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl">
        <div className="mb-4 flex items-center justify-between gap-2">
          <LanguageSwitcher />
          <SpeakButton text={t('loginVoiceHelp')} />
        </div>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-md">
            <Building2 className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{t('appName')}</h1>
          <p className="mt-1 text-sm font-semibold text-brand-700">{t('shopLoginTitle')}</p>
          <p className="mt-0.5 text-xs text-slate-500">{t('shopLoginSub')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">{t('phoneLabel')}</label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-3 h-5 w-5 text-emerald-600" />
              <input
                type="tel"
                inputMode="numeric"
                required
                className="input-field py-2.5 pl-11 text-base font-semibold"
                placeholder="9876543210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-slate-700">{t('passwordLabel')}</label>
              <button
                type="button"
                onClick={() => setShowForgot(true)}
                className="text-xs font-semibold text-brand-700 hover:underline"
              >
                {t('forgotPassword')}
              </button>
            </div>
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

        <p className="mt-4 text-center text-xs text-slate-500">
          Shop accounts are provisioned exclusively by the Super Admin.
        </p>

        <div className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
          Main business owner?{' '}
          <Link to="/admin/login" className="font-semibold text-brand-700 hover:underline">
            Super Admin Login
          </Link>
        </div>
      </div>

      {showForgot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Forgot Password</h3>
              <button onClick={() => setShowForgot(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-xs text-slate-500">
              Enter your registered mobile number to notify the Super Admin for a temporary password reset.
            </p>
            <form onSubmit={handleForgot} className="space-y-3">
              <input
                required
                type="tel"
                className="input-field"
                placeholder="10-digit registered mobile"
                value={forgotMobile}
                onChange={(e) => setForgotMobile(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowForgot(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={forgotLoading} className="btn-primary">
                  {forgotLoading ? 'Submitting...' : 'Request Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
