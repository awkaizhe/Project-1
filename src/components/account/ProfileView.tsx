import React, { useEffect, useRef, useState } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Sparkles,
  Save,
  CheckCircle2,
  Tag,
  Shield,
  Clock,
  Camera,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { uploadImage } from '../../lib/api';
import { AddressBook } from './AddressBook';
import { SellerUpgradeCard } from './SellerUpgradeCard';
import { Avatar } from '../common/Avatar';

export const ProfileView: React.FC = () => {
  const { currentUser, updateUser, wardrobeItems, outfits, orders, showToast, refreshData } = useApp();
  useEffect(() => { void refreshData(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone);
  const [bio, setBio] = useState(currentUser.bio || '');
  const [location, setLocation] = useState(currentUser.location || 'San Francisco, CA');
  const [newPref, setNewPref] = useState('');
  const [preferences, setPreferences] = useState<string[]>(
    currentUser.stylePreferences || ['Minimalist', 'Smart Casual', 'Sustainable Fabrics']
  );
  const [isSaving, setIsSaving] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Choose a JPEG, PNG, or WEBP profile image.', 'error');
      return;
    }
    uploadImage(file)
      .then((avatar) => { updateUser(currentUser.id, { avatar }); showToast('Profile photo uploaded. Save Profile Changes to keep other edits.', 'success'); })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const handleAddPref = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPref.trim() && !preferences.includes(newPref.trim())) {
      setPreferences([...preferences, newPref.trim()]);
      setNewPref('');
    }
  };

  const handleRemovePref = (tag: string) => {
    setPreferences(preferences.filter((p) => p !== tag));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    setTimeout(() => {
      updateUser(currentUser.id, {
        name,
        email,
        phone,
        bio,
        location,
        stylePreferences: preferences,
      });
      setIsSaving(false);
      showToast('Profile updated successfully!', 'success');
    }, 400);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Overview Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-stone-100">
          <div className="relative group">
            <Avatar src={currentUser.avatar} name={currentUser.name} className="w-24 h-24 rounded-2xl border-2 border-stone-100 shadow-sm" />
            <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => handleAvatarUpload(event.target.files?.[0])} />
            <button
              id="profile-avatar-change-btn"
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 p-2 bg-stone-900 text-white rounded-xl shadow-md hover:bg-stone-800 transition-all cursor-pointer"
              title="Change Profile Photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl font-bold text-stone-900 font-serif">
                {currentUser.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-stone-100 text-stone-800 border border-stone-200">
                {currentUser.role}
              </span>
              <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                Active Member
              </span>
            </div>
            <p className="text-xs text-stone-500">
              Member since {currentUser.createdAt || '2025'} • ID: {currentUser.id}
            </p>
          </div>
        </div>

        {/* User Stats Bar */}
        <div className="grid grid-cols-3 gap-4 pt-6 text-center">
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <div className="text-xl font-bold text-stone-900 font-serif">
              {(wardrobeItems || []).length}
            </div>
            <div className="text-xs text-stone-500 mt-0.5">Wardrobe Items</div>
          </div>
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <div className="text-xl font-bold text-stone-900 font-serif">
              {(outfits || []).length}
            </div>
            <div className="text-xs text-stone-500 mt-0.5">Styled Outfits</div>
          </div>
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-100">
            <div className="text-xl font-bold text-stone-900 font-serif">
              {(orders || []).length}
            </div>
            <div className="text-xs text-stone-500 mt-0.5">Marketplace Orders</div>
          </div>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
        <div>
          <h3 className="text-base font-semibold text-stone-900 font-serif">
            Personal & Contact Information
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Update your identity and reach details across PerStyle AI.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-phone-input"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Location / Region
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-location-input"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. San Francisco, CA"
                className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            About & Fashion Bio
          </label>
          <textarea
            id="profile-bio-input"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your personal style philosophy or wardrobe goals..."
            className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>

        {/* Style Preferences & AI Tags */}
        <div className="pt-2 border-t border-stone-100">
          <label className="block text-xs font-semibold text-stone-700 mb-1.5">
            Style Aesthetic & Sustainability Preferences
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {(preferences || []).map((pref) => (
              <span
                key={pref}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium bg-stone-100 text-stone-800 border border-stone-200"
              >
                <Tag className="w-3 h-3 text-stone-500" />
                <span>{pref}</span>
                <button
                  type="button"
                  onClick={() => handleRemovePref(pref)}
                  className="hover:text-rose-600 ml-1 text-stone-400"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              id="profile-add-pref-input"
              type="text"
              value={newPref}
              onChange={(e) => setNewPref(e.target.value)}
              placeholder="Add style preference (e.g. Streetwear, Cashmere, Vegan Leather)..."
              className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
            />
            <button
              id="profile-add-pref-btn"
              type="button"
              onClick={handleAddPref}
              className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Add Tag
            </button>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-stone-100 flex items-center justify-end">
          <button
            id="profile-save-btn"
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Updating Profile...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>

      <SellerUpgradeCard />

      <AddressBook />
    </div>
  );
};
