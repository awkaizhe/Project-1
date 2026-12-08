import React from 'react';
import { Truck, CheckCircle2, Clock, Receipt } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';

export type SaleItem = { id: string; orderId: string; orderNumber: string; name: string; price: number; quantity: number; imageUrl: string; size: string; status: 'processing' | 'shipped' | 'delivered'; date: string; buyerName: string; paymentMethod: string; deliveryAddress: { fullName?: string; phone?: string; address?: string; city?: string; postalCode?: string } };
export type SalesData = { items: SaleItem[]; summary: { itemsSold: number; revenue: number; processing: number; shipped: number; delivered: number } };

const badge: Record<SaleItem['status'], string> = { processing: 'bg-amber-100 text-amber-800', shipped: 'bg-sky-100 text-sky-800', delivered: 'bg-emerald-100 text-emerald-800' };

/** FR-32 sales records and FR-33 order status updates for the seller. */
export const SellerSalesPanel: React.FC<{ sales: SalesData | null; onChange: () => void }> = ({ sales, onChange }) => {
  const { showToast } = useApp();
  const move = (item: SaleItem, status: 'shipped' | 'delivered') =>
    api(`/api/seller/order-items/${item.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
      .then(() => { showToast(`"${item.name}" marked as ${status}. The buyer was notified.`, 'success'); onChange(); })
      .catch((error: Error) => showToast(error.message, 'error'));

  return (
    <div id="seller-sales-panel" className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-stone-100 flex items-center justify-between">
        <h3 className="text-sm font-bold text-stone-900 font-serif flex items-center gap-2"><Receipt className="w-4 h-4" />Sales Records and Orders ({sales?.items.length ?? 0})</h3>
        {sales && <span className="text-xs text-stone-600">{sales.summary.processing} to ship • {sales.summary.shipped} on the way • {sales.summary.delivered} delivered</span>}
      </div>
      {!sales || sales.items.length === 0 ? (
        <div className="p-8 text-center text-xs text-stone-600">No sales yet. When someone buys one of your listings it appears here.</div>
      ) : (
        <div className="divide-y divide-stone-100">
          {sales.items.map((item) => (
            <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-center gap-4">
              <img src={item.imageUrl} alt={item.name} className="w-14 h-16 rounded-lg object-cover border border-stone-200 shrink-0" />
              <div className="flex-1 min-w-0 text-xs space-y-0.5">
                <div className="font-semibold text-stone-900 truncate">{item.name} <span className="text-stone-500 font-normal">• Size {item.size} • ${item.price * item.quantity}</span></div>
                <div className="text-stone-600 font-mono">{item.orderNumber} • {item.date}</div>
                <div className="text-stone-600">Buyer: {item.buyerName} — ship to {[item.deliveryAddress.fullName, item.deliveryAddress.address, item.deliveryAddress.postalCode, item.deliveryAddress.city].filter(Boolean).join(', ')} {item.deliveryAddress.phone ? `(${item.deliveryAddress.phone})` : ''}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize flex items-center gap-1 ${badge[item.status]}`}>
                  {item.status === 'processing' ? <Clock className="w-3 h-3" /> : item.status === 'shipped' ? <Truck className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}{item.status}
                </span>
                {item.status === 'processing' && <button id={`mark-shipped-${item.id}`} onClick={() => move(item, 'shipped')} className="px-3 py-1.5 bg-stone-900 text-white rounded-lg text-[11px] font-semibold">Mark shipped</button>}
                {item.status === 'shipped' && <button id={`mark-delivered-${item.id}`} onClick={() => move(item, 'delivered')} className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg text-[11px] font-semibold">Mark delivered</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
