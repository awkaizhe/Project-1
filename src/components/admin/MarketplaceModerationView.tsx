import React, { useState, useEffect } from 'react';
import {
  Store,
  CheckCircle2,
  XCircle,
  Trash2,
  Eye,
  AlertTriangle,
  Tag,
  ShieldCheck,
  Check,
  X,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MarketplaceProduct } from '../../types';
import { ProductDetailsModal } from '../marketplace/ProductDetailsModal';

export const MarketplaceModerationView: React.FC = () => {
  const {
    marketplaceProducts,
    updateProduct,
    deleteProduct,
    selectedProduct,
    setSelectedProduct,
    showConfirmDialog,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const { globalSearch: headerSearch } = useApp();
  useEffect(() => { setSearchQuery(headerSearch); }, [headerSearch]);
  const [statusFilter, setStatusFilter] = useState<'All' | 'active' | 'pending' | 'sold'>('All');

  const handleUpdateStatus = (productId: string, newStatus: 'active' | 'pending' | 'sold') => {
    updateProduct(productId, { status: newStatus });
    showToast(`Product listing marked as ${newStatus}`, 'success');
  };

  const handleDeleteListingPrompt = (product: MarketplaceProduct) => {
    showConfirmDialog({
      title: 'Remove Marketplace Listing',
      message: `Are you sure you want to remove listing "${product.name}" from the circular catalogue?`,
      confirmText: 'Delete Listing',
      isDestructive: true,
      onConfirm: () => {
        deleteProduct(product.id);
      },
    });
  };

  const filteredProducts = (marketplaceProducts || []).filter((p) => {
    if (!p) return false;
    const matchSearch =
      searchQuery.trim() === '' ||
      (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sellerName || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchStatus = statusFilter === 'All' || p.status === statusFilter;

    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-stone-900 font-serif">
              Marketplace Listings Moderation
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-900 text-white">
              Catalog Compliance
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">
            Audit seller second-hand inventory, condition disclosures, and pricing validity.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5">
          {(['All', 'active', 'pending', 'sold'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="admin-listing-search-input"
            type="text"
            placeholder="Search by title, seller..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>
      </div>

      {/* Moderation Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 font-serif">
            Marketplace Catalog Items ({(filteredProducts || []).length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-600 font-bold uppercase tracking-wider text-[10px] border-b border-stone-200">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Item Information</th>
                <th className="py-3.5 px-4">Seller Account</th>
                <th className="py-3.5 px-4">Price & Condition</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(filteredProducts || []).map((product) => (
                <tr
                  key={product.id}
                  id={`admin-listing-row-${product.id}`}
                  className="hover:bg-stone-50/60 transition-colors"
                >
                  {/* Item Info */}
                  <td className="py-4 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-12 h-14 rounded-xl object-cover border border-stone-200 shrink-0 cursor-pointer"
                        onClick={() => setSelectedProduct(product)}
                      />
                      <div className="min-w-0">
                        <div
                          onClick={() => setSelectedProduct(product)}
                          className="font-semibold text-stone-900 truncate hover:text-emerald-700 cursor-pointer"
                        >
                          {product.name}
                        </div>
                        <div className="text-stone-600 text-[11px]">
                          Category: {product.category} • Size: {product.size}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Seller */}
                  <td className="py-4 px-4">
                    <div className="text-stone-900 font-medium">{product.sellerName}</div>
                    <div className="text-[10px] text-stone-600">ID: {product.sellerId}</div>
                  </td>

                  {/* Price & Condition */}
                  <td className="py-4 px-4">
                    <div className="font-bold text-stone-900 font-serif">
                      ${product.price}
                    </div>
                    <div className="text-[11px] text-stone-600">
                      Condition: {product.condition}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        product.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : product.status === 'sold'
                          ? 'bg-stone-200 text-stone-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {product.status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedProduct(product)}
                        className="p-1.5 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 cursor-pointer"
                        title="View product"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {product.status !== 'active' ? (
                        <button
                          onClick={() => handleUpdateStatus(product.id, 'active')}
                          className="px-2 py-1 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 text-[11px] font-medium cursor-pointer"
                        >
                          Approve
                        </button>
                      ) : (
                        <button
                          onClick={() => handleUpdateStatus(product.id, 'pending')}
                          className="px-2 py-1 rounded-lg bg-amber-600 text-white hover:bg-amber-700 text-[11px] font-medium cursor-pointer"
                        >
                          Suspend
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteListingPrompt(product)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete listing"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
};
