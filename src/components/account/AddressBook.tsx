import React, { useEffect, useState } from 'react';
import { MapPin, Plus, Pencil, Trash2, Star, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';

export type SavedAddress = { id: string; label: string; fullName: string; phone: string; address: string; city: string; postalCode: string; country: string; isDefault: boolean };
type Draft = Omit<SavedAddress, 'id' | 'phone'>;
const input = 'w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400';

export const AddressBook: React.FC = () => {
  const { currentUser, showToast } = useApp();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const blank: Draft = { label: 'Home', fullName: currentUser.name, address: '', city: '', postalCode: '', country: 'Malaysia', isDefault: false };
  const [draft, setDraft] = useState<Draft>(blank);

  const load = () => api<SavedAddress[]>('/api/addresses').then(setAddresses).catch(() => {});
  useEffect(() => { void load(); }, []);

  const startNew = () => { setDraft({ ...blank, isDefault: addresses.length === 0 }); setEditing('new'); };
  const startEdit = (a: SavedAddress) => { setDraft({ label: a.label, fullName: a.fullName, address: a.address, city: a.city, postalCode: a.postalCode, country: a.country, isDefault: a.isDefault }); setEditing(a.id); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing === 'new') await api('/api/addresses', { method: 'POST', body: JSON.stringify(draft) });
      else await api(`/api/addresses/${editing}`, { method: 'PATCH', body: JSON.stringify(draft) });
      setEditing(null); await load(); showToast('Address saved.', 'success');
    } catch (error) { showToast((error as Error).message, 'error'); }
  };
  const makeDefault = async (id: string) => { try { await api(`/api/addresses/${id}/default`, { method: 'POST' }); await load(); showToast('Default address updated.', 'success'); } catch (error) { showToast((error as Error).message, 'error'); } };
  const remove = async (id: string) => { try { await api(`/api/addresses/${id}`, { method: 'DELETE' }); setConfirmDelete(null); await load(); showToast('Address removed.', 'info'); } catch (error) { showToast((error as Error).message, 'error'); } };

  return (
    <div id="address-book" className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-serif font-bold text-stone-900 flex items-center gap-2"><MapPin className="w-4 h-4" />Saved Addresses</h3>
          <p className="text-xs text-stone-600 mt-0.5">Save several delivery addresses and pick a default for checkout. Your phone number comes from the profile above.</p>
        </div>
        {editing === null && <button id="add-address-btn" type="button" onClick={startNew} className="flex items-center gap-1.5 px-3.5 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl"><Plus className="w-3.5 h-3.5" />Add Address</button>}
      </div>

      {addresses.length === 0 && editing === null && <p className="text-xs text-stone-500 border border-dashed border-stone-300 rounded-xl p-5 text-center">No saved addresses yet. Add one so checkout can fill it in for you.</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {addresses.map((a) => (
          <div key={a.id} className={`rounded-xl border p-4 text-xs space-y-1 ${a.isDefault ? 'border-stone-900 bg-stone-50' : 'border-stone-200'}`}>
            <div className="flex items-center justify-between gap-2">
              <b className="text-stone-900">{a.label}</b>
              {a.isDefault ? <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-900 text-white">Default</span> : <button type="button" onClick={() => void makeDefault(a.id)} className="flex items-center gap-1 text-[11px] font-semibold text-stone-600 hover:text-stone-900"><Star className="w-3 h-3" />Set as default</button>}
            </div>
            <div className="text-stone-800">{a.fullName}</div>
            <div className="text-stone-600">{a.address}, {a.postalCode} {a.city}, {a.country}</div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => startEdit(a)} className="flex items-center gap-1 text-[11px] font-semibold text-stone-700 hover:text-stone-900"><Pencil className="w-3 h-3" />Edit</button>
              {confirmDelete === a.id
                ? <span className="flex items-center gap-2 text-[11px]"><button type="button" onClick={() => void remove(a.id)} className="font-semibold text-rose-600">Confirm delete</button><button type="button" onClick={() => setConfirmDelete(null)} className="text-stone-500">Cancel</button></span>
                : <button type="button" onClick={() => setConfirmDelete(a.id)} className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700"><Trash2 className="w-3 h-3" />Delete</button>}
            </div>
          </div>
        ))}
      </div>

      {editing !== null && (
        <form onSubmit={save} className="border border-stone-200 rounded-xl p-4 space-y-3 bg-stone-50/60">
          <div className="flex items-center justify-between"><b className="text-xs text-stone-900">{editing === 'new' ? 'New address' : 'Edit address'}</b><button type="button" onClick={() => setEditing(null)} className="text-stone-500"><X className="w-4 h-4" /></button></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-stone-700">Label (Home, Office…)<input id="address-label" required maxLength={30} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} className={`${input} mt-1`} /></label>
            <label className="text-xs font-semibold text-stone-700">Recipient name<input id="address-name" required minLength={2} value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} className={`${input} mt-1`} /></label>
          </div>
          <label className="block text-xs font-semibold text-stone-700">Street address<input id="address-line" required minLength={3} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} className={`${input} mt-1`} /></label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs font-semibold text-stone-700">City<input id="address-city" required value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={`${input} mt-1`} /></label>
            <label className="text-xs font-semibold text-stone-700">Postal code<input id="address-postal" required minLength={3} value={draft.postalCode} onChange={(e) => setDraft({ ...draft, postalCode: e.target.value })} className={`${input} mt-1`} /></label>
            <label className="text-xs font-semibold text-stone-700">Country<input id="address-country" required value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} className={`${input} mt-1`} /></label>
          </div>
          <label className="flex items-center gap-2 text-xs text-stone-700"><input type="checkbox" checked={draft.isDefault} onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })} />Use as my default delivery address</label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs">Cancel</button><button id="save-address-btn" className="px-5 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl">Save Address</button></div>
        </form>
      )}
    </div>
  );
};
