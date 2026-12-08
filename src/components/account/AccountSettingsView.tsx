import React, { useState } from 'react';
import {
  Lock,
  Shield,
  Bell,
  Eye,
  EyeOff,
  Save,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import { passwordProblem } from './PasswordRecovery';

export const AccountSettingsView: React.FC = () => {
  const { showToast, showConfirmDialog, logout, currentUser } = useApp();

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [passError, setPassError] = useState('');

  const [saving, setSaving] = useState(false);
  const [deactivatePassword, setDeactivatePassword] = useState('');

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    if (!currentPassword) return setPassError('Current password is required.');
    const problem = passwordProblem(newPassword);
    if (problem) return setPassError(problem);
    if (newPassword !== confirmPassword) return setPassError('New passwords do not match.');
    setSaving(true);
    try {
      await api('/api/profile/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
      showToast('Password changed successfully!', 'success');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (error) { setPassError((error as Error).message); }
    finally { setSaving(false); }
  };

  const handleDeleteAccount = () => {
    if (!deactivatePassword) return showToast('Enter your password to confirm deactivation.', 'error');
    showConfirmDialog({
      title: 'Deactivate Account',
      message: 'Are you sure you want to deactivate your PerStyle AI account? You will be signed out, your marketplace listings will be removed, and only an administrator can reactivate the account.',
      confirmText: 'Deactivate',
      isDestructive: true,
      onConfirm: () => {
        api('/api/profile/deactivate', { method: 'POST', body: JSON.stringify({ password: deactivatePassword }) })
          .then(() => { showToast('Your account has been deactivated.', 'info'); logout(); })
          .catch((error: Error) => showToast(error.message, 'error'));
      },
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Change Password Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-5">
        <div>
          <div className="flex items-center gap-2 text-stone-900 font-semibold font-serif text-lg">
            <Lock className="w-5 h-5 text-stone-700" />
            <span>Security & Password</span>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            Ensure your account is protected with a strong, unique password.
          </p>
        </div>

        {passError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-700 rounded-xl">
            {passError}
          </div>
        )}

        <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Current Password
            </label>
            <input
              id="current-password-input"
              type={showPass ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                New Password
              </label>
              <input
                id="new-password-input"
                type={showPass ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="8+ chars, upper, lower, number"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Confirm New Password
              </label>
              <input
                id="confirm-new-password-input"
                type={showPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="text-xs text-stone-600 hover:text-stone-900 flex items-center gap-1.5 cursor-pointer"
            >
              {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPass ? 'Hide passwords' : 'Show passwords'}</span>
            </button>

            <button
              id="update-password-submit-btn"
              type="submit"
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-xs"
            >
              Update Password
            </button>
          </div>
        </form>
      </div>

      {/* Deactivate account */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-rose-100 shadow-sm space-y-4">
        <div>
          <div className="flex items-center gap-2 text-stone-900 font-semibold font-serif text-lg">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            <span>Deactivate Account</span>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            You will be signed out and your marketplace listings will be removed. Only an administrator can reactivate the account.
          </p>
        </div>
        {currentUser?.role === 'admin' ? (
          <p className="text-xs text-stone-600">Administrator accounts cannot be deactivated here.</p>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">Confirm with your password</label>
              <input
                id="deactivate-password-input"
                type="password"
                value={deactivatePassword}
                onChange={(e) => setDeactivatePassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-300"
              />
            </div>
            <button
              id="danger-deactivate-btn"
              type="button"
              onClick={handleDeleteAccount}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              Deactivate Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
