import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ArrowLeft } from 'lucide-react';
import { api } from '../../lib/api';

export const passwordProblem = (password: string): string => {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[a-z]/.test(password)) return 'Password must include a lowercase letter';
  if (!/[A-Z]/.test(password)) return 'Password must include an uppercase letter';
  if (!/\d/.test(password)) return 'Password must include a number';
  return '';
};
export const phoneProblem = (phone: string): string => (/^\+?[0-9][0-9\s-]{6,19}$/.test(phone.trim()) ? '' : 'Enter a valid phone number, for example +60 12-345 6789');

const shell = 'max-w-md mx-auto py-10 px-4';
const card = 'bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-8 space-y-4';
const input = 'w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-3 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-900/10';
const button = 'w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50';

export const ForgotPasswordForm: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ message: string; resetLink?: string } | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (!email.includes('@')) return setError('Please provide a valid email address.');
    setBusy(true);
    api<{ message: string; resetLink?: string }>('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: email.trim() }) })
      .then(setDone).catch((err: Error) => setError(err.message)).finally(() => setBusy(false));
  };
  return (
    <div className={shell}><div className={card} id="forgot-password-card">
      <div><h2 className="text-2xl font-bold font-serif text-stone-900">Forgot your password?</h2><p className="text-xs text-stone-600 mt-1">Enter the email you registered with and we will create a reset link that works for 15 minutes.</p></div>
      {done ? (
        <div className="space-y-3 text-xs">
          <p className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-3" id="forgot-password-message">{done.message}</p>
          {done.resetLink && <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-900 break-all">Demo mode (no e-mail server): <a id="demo-reset-link" className="underline font-semibold" href={done.resetLink}>Open the reset link</a></div>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="relative"><Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input id="forgot-email-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={input} /></div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button id="forgot-submit-btn" type="submit" disabled={busy} className={button}><span>{busy ? 'Please wait...' : 'Create reset link'}</span><ArrowRight className="w-4 h-4" /></button>
        </form>
      )}
      <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-xs font-semibold text-stone-700"><ArrowLeft className="w-3.5 h-3.5" />Back to sign in</button>
    </div></div>
  );
};

export const ResetPasswordForm: React.FC<{ token: string; onDone: () => void }> = ({ token, onDone }) => {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError('Passwords do not match');
    setBusy(true);
    api<{ message: string }>('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) })
      .then((r) => setOk(r.message)).catch((err: Error) => setError(err.message)).finally(() => setBusy(false));
  };
  return (
    <div className={shell}><div className={card} id="reset-password-card">
      <div><h2 className="text-2xl font-bold font-serif text-stone-900">Choose a new password</h2><p className="text-xs text-stone-600 mt-1">At least 8 characters with an uppercase letter, a lowercase letter and a number.</p></div>
      {ok ? (
        <div className="space-y-3"><p id="reset-success" className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-3">{ok}</p><button id="reset-done-btn" type="button" onClick={onDone} className={button}>Go to sign in</button></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="relative"><Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input id="reset-password-input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" className={input} /></div>
          <div className="relative"><Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input id="reset-confirm-input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat new password" className={input} /></div>
          {error && <p id="reset-error" className="text-xs text-rose-600">{error}</p>}
          <button id="reset-submit-btn" type="submit" disabled={busy} className={button}><span>{busy ? 'Saving...' : 'Change password'}</span><ArrowRight className="w-4 h-4" /></button>
        </form>
      )}
    </div></div>
  );
};
