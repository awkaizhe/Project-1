import React, { useEffect, useState } from 'react';
import { X, Clock, Truck, CheckCircle2, MapPin, CreditCard, MessageCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import { setChatTarget } from '../../lib/notificationStore';
import type { Order } from '../../types';
import type { SavedAddress } from '../account/AddressBook';

const steps = [
  { key: 'Processing', label: 'Order placed', icon: Clock },
  { key: 'Shipped', label: 'Shipped', icon: Truck },
  { key: 'Delivered', label: 'Delivered', icon: CheckCircle2 },
] as const;

export const OrderDetailModal: React.FC<{ order: Order; onClose: () => void }> = ({ order, onClose }) => {
  const { updateOrderAddress, setActiveView } = useApp();
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [choice, setChoice] = useState('');
  const [editing, setEditing] = useState(false);
  const canChange = order.status === 'Processing';
  const currentStep = steps.findIndex((s) => s.key === order.status);
  const a = order.deliveryAddress || ({} as Order['deliveryAddress']);

  useEffect(() => {
    if (!editing) return;
    api<SavedAddress[]>('/api/addresses').then((list) => { setSaved(list); setChoice(list[0]?.id || ''); }).catch(() => setSaved([]));
  }, [editing]);

  const apply = async () => {
    const target = saved.find((x) => x.id === choice);
    if (!target) return;
    if (await updateOrderAddress(order.id, { fullName: target.fullName, phone: target.phone || a.phone, address: target.address, city: target.city, postalCode: target.postalCode, country: target.country })) setEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div id="order-detail-modal" onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 relative space-y-5">
        <button onClick={onClose} aria-label="Close order details" className="absolute top-4 right-4"><X className="w-5 h-5" /></button>
        <div>
          <h3 className="text-lg font-bold font-serif text-stone-900">Order Details</h3>
          <p className="text-xs text-stone-600 font-mono mt-0.5">{order.orderNumber || order.id}</p>
          <p className="text-[11px] text-stone-500">Placed on {order.date}</p>
        </div>

        <div className="flex items-center">
          {steps.map((step, index) => {
            const Icon = step.icon; const done = index <= currentStep;
            return (
              <React.Fragment key={step.key}>
                <div className="flex flex-col items-center gap-1 w-20">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${done ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-400'}`}><Icon className="w-4 h-4" /></div>
                  <span className={`text-[10px] font-semibold ${done ? 'text-stone-900' : 'text-stone-400'}`}>{step.label}</span>
                </div>
                {index < steps.length - 1 && <div className={`flex-1 h-0.5 -mt-4 ${index < currentStep ? 'bg-stone-900' : 'bg-stone-200'}`} />}
              </React.Fragment>
            );
          })}
        </div>

        <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl px-4">
          {(order.items || []).map((item, index) => (
            <div key={item.productId || index} className="py-3 flex items-center gap-3">
              <img src={item.imageUrl} alt={item.name} className="w-14 h-16 rounded-lg object-cover border border-stone-200 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-stone-900 truncate">{item.name}</div>
                <div className="text-[11px] text-stone-600">Qty {item.quantity} • Size {item.size}</div>
                <div className="text-[11px] text-stone-500">${item.price} each</div>
              </div>
              <div className="text-xs font-bold font-serif text-stone-900">${item.price * item.quantity}</div>
            </div>
          ))}
        </div>

        <div className="text-xs space-y-1.5 bg-stone-50 border border-stone-200 rounded-xl p-4">
          <div className="flex justify-between"><span className="text-stone-600">Subtotal</span><span>${order.subtotal}</span></div>
          <div className="flex justify-between"><span className="text-stone-600">Shipping</span><span>{order.shippingFee ? `$${order.shippingFee}` : 'Free'}</span></div>
          <div className="flex justify-between font-bold text-stone-900 pt-1.5 border-t border-stone-200"><span>Total paid</span><span className="font-serif">${order.totalAmount}</span></div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="border border-stone-200 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-stone-900"><MapPin className="w-3.5 h-3.5" />Delivery address</div>
            <div className="text-stone-700">{a.fullName}</div>
            <div className="text-stone-600">{a.address}</div>
            <div className="text-stone-600">{a.postalCode} {a.city}{a.country ? `, ${a.country}` : ''}</div>
            <div className="text-stone-600">{a.phone}</div>
            <p className="text-[10px] text-stone-500 pt-1">This is a copy saved with your order. Editing or deleting addresses in your profile does not change it.</p>
          </div>
          <div className="border border-stone-200 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-stone-900"><CreditCard className="w-3.5 h-3.5" />Payment</div>
            <div className="text-stone-700">{order.paymentMethod}</div>
            <div className="text-[10px] text-stone-500">Demo payment: no real money was charged.</div>
          </div>
        </div>

        {canChange && !editing && (
          <button id="change-order-address-btn" onClick={() => setEditing(true)} className="text-xs font-semibold text-stone-800 underline">Change delivery address (before it ships)</button>
        )}
        {canChange && editing && (
          <div className="border border-stone-200 rounded-xl p-4 space-y-3 text-xs">
            {saved.length === 0 ? <p className="text-stone-600">You have no saved addresses. Add one in Profile first.</p> : (
              <select id="order-address-select" value={choice} onChange={(e) => setChoice(e.target.value)} className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2">
                {saved.map((x) => <option key={x.id} value={x.id}>{x.label} - {x.address}, {x.city}</option>)}
              </select>
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(false)} className="px-3 py-2">Cancel</button>
              <button id="apply-order-address-btn" disabled={!choice} onClick={apply} className="px-4 py-2 bg-stone-900 text-white font-semibold rounded-xl disabled:opacity-40">Use this address</button>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          {order.items?.[0]?.sellerId && (
            <button onClick={() => { setChatTarget({ orderId: order.id, sellerId: order.items[0].sellerId as string }); onClose(); setActiveView('messages'); }} className="flex items-center gap-1.5 px-4 py-2 border border-stone-300 text-xs font-semibold rounded-xl"><MessageCircle className="w-3.5 h-3.5" />Message Seller</button>
          )}
          <button onClick={onClose} className="px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl">Close</button>
        </div>
      </div>
    </div>
  );
};
