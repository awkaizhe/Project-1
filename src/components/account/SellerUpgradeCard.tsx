import React, { useState } from 'react';
import { Store, CheckCircle2, Tag } from 'lucide-react';
import { useApp } from '../../context/AppContext';

/** Profile section that lets a Customer upgrade to a Seller account (FR-06). */
export const SellerUpgradeCard: React.FC = () => {
  const { currentUser, upgradeToSeller, setActiveView } = useApp();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  if (currentUser.role === 'admin') return null;

  if (currentUser.role === 'seller') {
    return (
      <div id="seller-status-card" className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" />
          <div><h3 className="font-serif font-bold text-stone-900">Seller account active</h3><p className="text-xs text-stone-600 mt-0.5">You can list pre-loved items, manage your listings and chat with buyers about orders.</p></div>
        </div>
        <button type="button" onClick={() => setActiveView('seller-listings')} className="flex items-center gap-2 px-4 py-2.5 bg-stone-900 text-white text-xs font-semibold rounded-xl"><Tag className="w-4 h-4" />Manage My Listings</button>
      </div>
    );
  }

  return (
    <div id="seller-upgrade-card" className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
      <div className="flex items-start gap-3">
        <Store className="w-5 h-5 text-stone-700 mt-0.5" />
        <div><h3 className="font-serif font-bold text-stone-900">Become a Seller</h3><p className="text-xs text-stone-600 mt-0.5">Want to sell clothes you no longer wear? Upgrade your account to create and manage marketplace listings. Your wardrobe, outfits and orders stay exactly as they are.</p></div>
      </div>
      <ul className="text-xs text-stone-600 list-disc pl-9 space-y-1">
        <li>List pre-loved items with photos, price, size and condition.</li>
        <li>Receive order notifications and chat with buyers.</li>
        <li>You can still shop, build outfits and use the AI services.</li>
      </ul>
      <label className="flex items-start gap-2 text-xs text-stone-700 bg-stone-50 border border-stone-200 rounded-xl p-3">
        <input id="seller-terms-checkbox" type="checkbox" className="mt-0.5" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>I agree to describe items honestly (condition, size and photos), ship orders promptly and follow the marketplace rules.</span>
      </label>
      <div className="flex justify-end">
        <button id="upgrade-to-seller-btn" type="button" disabled={!agreed || busy} onClick={async () => { setBusy(true); await upgradeToSeller(); setBusy(false); }} className="px-5 py-2.5 bg-stone-900 text-white text-xs font-semibold rounded-xl disabled:opacity-40">{busy ? 'Upgrading...' : 'Upgrade to Seller'}</button>
      </div>
    </div>
  );
};
