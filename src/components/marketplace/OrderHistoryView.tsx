import React, { useEffect, useState } from 'react';
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  ExternalLink,
  ChevronRight,
  Sparkles,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { setChatTarget } from '../../lib/notificationStore';
import { Order } from '../../types';
import { OrderDetailModal } from './OrderDetailModal';

export const OrderHistoryView: React.FC = () => {
  const { orders, setActiveView, refreshData } = useApp();
  // Sellers update the status, so reload the orders whenever this page opens.
  useEffect(() => { void refreshData(); }, []);
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const openOrder = (orders || []).find((order) => order.id === openOrderId);

  const filteredOrders = (orders || []).filter((order) => {
    if (!order) return false;
    if (selectedStatus === 'All') return true;
    return (order.status || '').toLowerCase() === selectedStatus.toLowerCase();
  });

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'Delivered':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> Delivered
          </span>
        );
      case 'Shipped':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
            <Truck className="w-3 h-3" /> In Transit
          </span>
        );
      case 'Processing':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            <Clock className="w-3 h-3" /> Processing
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Order Purchase History
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Track and review your circular marketplace orders and invoices.
          </p>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5">
          {['All', 'Processing', 'Shipped', 'Delivered'].map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                selectedStatus === st
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {(filteredOrders || []).length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 shadow-sm space-y-4">
          <Package className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="text-base font-bold text-stone-900 font-serif">
            No orders found
          </h3>
          <p className="text-xs text-stone-600 max-w-sm mx-auto">
            You haven't completed any second-hand fashion orders matching this status yet.
          </p>
          <button
            onClick={() => setActiveView('marketplace')}
            className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold"
          >
            Explore Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {(filteredOrders || []).map((order) => (
            <div
              key={order.id}
              id={`order-card-${order.id}`}
              role="button"
              tabIndex={0}
              onClick={() => setOpenOrderId(order.id)}
              onKeyDown={(e) => { if (e.key === 'Enter') setOpenOrderId(order.id); }}
              className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden cursor-pointer hover:border-stone-400 hover:shadow-md transition"
            >
              {/* Order Card Top Bar */}
              <div className="p-4 sm:p-5 bg-stone-50/70 border-b border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4 flex-wrap">
                  <div>
                    <span className="text-stone-600 font-semibold block text-[10px] uppercase">
                      Order Reference
                    </span>
                    <span className="font-mono font-bold text-stone-900">
                      {order.orderNumber || order.id}
                    </span>
                  </div>

                  <div>
                    <span className="text-stone-600 font-semibold block text-[10px] uppercase">
                      Order Placed
                    </span>
                    <span className="text-stone-800 font-medium">
                      {order.date || 'Recent'}
                    </span>
                  </div>

                  <div>
                    <span className="text-stone-600 font-semibold block text-[10px] uppercase">
                      Total Paid
                    </span>
                    <span className="font-bold text-stone-900 font-serif">
                      ${order.totalAmount}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {order.items?.[0]?.sellerId && (
                    <button
                      id={`message-seller-${order.id}`}
                      onClick={(e) => { e.stopPropagation(); setChatTarget({ orderId: order.id, sellerId: order.items[0].sellerId as string }); setActiveView('messages'); }}
                      className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-[11px] font-semibold text-stone-800 hover:bg-stone-100"
                    >
                      Message Seller
                    </button>
                  )}
                  {getStatusBadge(order.status)}
                </div>
              </div>

              {/* Order Items List */}
              <div className="p-5 divide-y divide-stone-100">
                {(order.items || []).map((item, idx) => (
                  <div
                    key={item.productId || `item-${idx}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-16 rounded-xl object-cover border border-stone-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-stone-900 truncate">
                          {item.name}
                        </h4>
                        <div className="text-[11px] text-stone-600 mt-0.5">
                          Qty {item.quantity} • Size {item.size}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs font-bold text-stone-900 font-serif text-right shrink-0">
                      ${item.price * item.quantity}
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer info: Delivery to */}
              <div className="px-5 py-3 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
                <div>
                  <span className="font-semibold text-stone-700">Delivered to: </span>
                  <span>
                    {order.deliveryAddress?.fullName || 'Customer'}, {order.deliveryAddress?.address || ''}, {order.deliveryAddress?.city || ''}
                  </span>
                </div>
                <span className="flex items-center gap-2 text-[11px] font-medium text-emerald-700">
                  {order.paymentMethod}
                  <span className="inline-flex items-center text-stone-700 font-semibold">View details<ChevronRight className="w-3.5 h-3.5" /></span>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      {openOrder && <OrderDetailModal order={openOrder} onClose={() => setOpenOrderId(null)} />}
    </div>
  );
};
