import React, { useState } from 'react';
import { ForgotPasswordForm, ResetPasswordForm, passwordProblem, phoneProblem } from './PasswordRecovery';
import {
  Eye,
  EyeOff,
  Shield,
  Store,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Lock,
  Mail,
  User,
  Phone,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';

export const LoginRegisterView: React.FC = () => {
  const { showToast, login } = useApp();

  const [isRegister, setIsRegister] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(() => new URLSearchParams(window.location.search).get('reset'));

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<'customer' | 'seller'>('customer');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [isRegistering, setIsRegistering] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail.trim() || !loginEmail.includes('@')) {
      setLoginError('Please provide a valid email address.');
      return;
    }
    if (!loginPassword || loginPassword.length < 8) {
      setLoginError('Password must be at least 8 characters.');
      return;
    }

    api<{ user: any }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: loginEmail, password: loginPassword }) })
      .then(({ user }) => { login(user, user.role === 'admin' ? 'admin-users' : user.role === 'seller' ? 'seller-listings' : 'wardrobe'); showToast(`Welcome back, ${user.name}!`); })
      .catch((error: Error) => setLoginError(error.message));
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!regName.trim()) {
      errors.name = 'Full name is required';
    }
    if (!regEmail.trim() || !regEmail.includes('@')) {
      errors.email = 'A valid email address is required';
    }
    if (phoneProblem(regPhone)) {
      errors.phone = phoneProblem(regPhone);
    }
    if (passwordProblem(regPassword)) {
      errors.password = passwordProblem(regPassword);
    }
    if (regPassword !== regConfirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setRegErrors(errors);
      return;
    }

    setRegErrors({});
    setIsRegistering(true);
    api<{ user: any }>('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: regName.trim(), email: regEmail.trim(), phone: regPhone.trim(), password: regPassword, role: regRole }) })
      .then(({ user }) => { login(user, user.role === 'seller' ? 'seller-listings' : 'wardrobe'); showToast(`Account registered successfully as ${user.role.toUpperCase()}!`, 'success'); })
      .catch((error: Error) => setRegErrors({ form: error.message }))
      .finally(() => setIsRegistering(false));
  };

  if (resetToken) return <ResetPasswordForm token={resetToken} onDone={() => { window.history.replaceState({}, '', window.location.pathname); setResetToken(null); }} />;
  if (showForgot) return <ForgotPasswordForm onBack={() => setShowForgot(false)} />;

  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10 px-4">
      {/* Header Banner */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-stone-900 text-white mb-3 shadow-md">
          <Sparkles className="w-6 h-6 text-emerald-400" />
        </div>
        <h2 className="text-3xl font-bold text-stone-900 font-serif">
          {isRegister ? 'Create Your Account' : 'Welcome Back to PerStyle AI'}
        </h2>
        <p className="text-sm text-stone-600 mt-2 max-w-md mx-auto">
          AI-driven digital wardrobe intelligence and circular pre-loved fashion marketplace.
        </p>
      </div>

      <div className="max-w-xl mx-auto">
        {/* Main Auth Form Box */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm">
          {/* Mode Switcher Tabs */}
          <div className="flex p-1 bg-stone-100 rounded-xl mb-6">
            <button
              id="auth-tab-login-btn"
              type="button"
              onClick={() => {
                setIsRegister(false);
                setRegErrors({});
                setLoginError('');
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                !isRegister
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Sign In
            </button>
            <button
              id="auth-tab-register-btn"
              type="button"
              onClick={() => {
                setIsRegister(true);
                setRegErrors({});
                setLoginError('');
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                isRegister
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              New Registration
            </button>
          </div>

          {!isRegister ? (
            /* LOGIN FORM */
            <form onSubmit={handleLogin} className="space-y-4">
              {loginError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email-input"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-stone-700">
                    Password
                  </label>
                  <button id="forgot-password-link" type="button" onClick={() => setShowForgot(true)} className="text-xs font-semibold text-stone-700 underline">Forgot password?</button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password-input"
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-10 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                id="login-submit-btn"
                type="submit"
                className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>Sign In to PerStyle AI</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* REGISTRATION FORM */
            <form onSubmit={handleRegister} className="space-y-4">
              {regErrors.form && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-700 rounded-xl" role="alert">
                  {regErrors.form}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    id="reg-role-customer-btn"
                    onClick={() => setRegRole('customer')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      regRole === 'customer'
                        ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                        : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-xs text-stone-900">
                      <User className="w-4 h-4 text-emerald-700" />
                      <span>Customer</span>
                    </div>
                    <p className="text-[11px] text-stone-600 mt-1">
                      Digital wardrobe, AI styling & shopping
                    </p>
                  </button>

                  <button
                    type="button"
                    id="reg-role-seller-btn"
                    onClick={() => setRegRole('seller')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      regRole === 'seller'
                        ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                        : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-xs text-stone-900">
                      <Store className="w-4 h-4 text-emerald-700" />
                      <span>Seller</span>
                    </div>
                    <p className="text-[11px] text-stone-600 mt-1">
                      Customer perks + marketplace listings
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-name-input"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Elena Vance"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                  />
                </div>
                {regErrors.name && (
                  <p className="text-[11px] text-rose-600 mt-1">{regErrors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-email-input"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@domain.com"
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                    />
                  </div>
                  {regErrors.email && (
                    <p className="text-[11px] text-rose-600 mt-1">{regErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-phone-input"
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                    />
                  </div>
                  {regErrors.phone && (
                    <p className="text-[11px] text-rose-600 mt-1">{regErrors.phone}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-password-input"
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="8+ chars, upper, lower and a number"
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-8 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                    >
                      {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {regErrors.password && (
                    <p className="text-[11px] text-rose-600 mt-1">{regErrors.password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-confirm-password-input"
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                    />
                  </div>
                  {regErrors.confirmPassword && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {regErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-600 flex items-start gap-2">
                <Shield className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Administrator accounts</strong> are governed centrally and cannot be self-registered.
                </span>
              </div>

              <button
                id="reg-submit-btn"
                type="submit"
                disabled={isRegistering}
                className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>{isRegistering ? 'Creating account…' : 'Create PerStyle Account'}</span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};
