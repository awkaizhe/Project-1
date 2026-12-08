import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Tag,
  Eye,
  Edit2,
  Trash2,
  X,
  Sparkles,
  ShoppingBag,
  DollarSign,
  TrendingUp,
  Package,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ClothingCategory,
  ItemCondition,
  MarketplaceProduct,
} from '../../types';
import { api, uploadImage } from '../../lib/api';
import { SalesData, SellerSalesPanel } from './SellerSalesPanel';

export const SellerListingManagementView: React.FC = () => {
  const {
    marketplaceProducts,
    currentUser,
    addProduct,
    updateProduct,
    deleteProduct,
    showConfirmDialog,
    showToast,
  } = useApp();

  // Filter listings to this seller or show sample seller listings
  const sellerListings = (marketplaceProducts || []).filter(
    (p) => p && p.sellerId === currentUser.id
  );

  const [sales, setSales] = useState<SalesData | null>(null);
  const loadSales = useCallback(() => { api<SalesData>('/api/seller/sales').then(setSales).catch(() => setSales(null)); }, []);
  useEffect(() => { loadSales(); }, [loadSales]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<MarketplaceProduct | null>(null);
  const [editingProduct, setEditingProduct] = useState<MarketplaceProduct | null>(null);

  // Add form state
  const [formData, setFormData] = useState({
    name: '',
    price: 95,
    originalPrice: 180,
    category: 'Outerwear' as ClothingCategory,
    size: 'M',
    colour: 'Beige',
    condition: 'Excellent' as ItemCondition,
    description: '',
    imageUrl: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80',
  });

  // Edit form state
  const [editFormData, setEditFormData] = useState<Partial<MarketplaceProduct>>({});

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      price: 85,
      originalPrice: 180,
      category: 'Outerwear',
      size: 'M',
      colour: 'Navy',
      condition: 'Excellent',
      description: 'Well-cared pre-loved garment with original tags, dry cleaned and spotless.',
      imageUrl: 'https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=800&q=80',
    });
    setIsAddModalOpen(true);
  };

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || formData.price <= 0) {
      showToast('Please provide a valid title and price', 'error');
      return;
    }

    addProduct({
      name: formData.name.trim(),
      price: Number(formData.price),
      originalPrice: Number(formData.originalPrice) || undefined,
      category: formData.category,
      size: formData.size.trim(),
      colour: formData.colour.trim(),
      condition: formData.condition,
      description: formData.description.trim(),
      imageUrl: formData.imageUrl.trim() || 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=800&q=80',
    });

    setIsAddModalOpen(false);
  };

  const handleOpenEdit = (product: MarketplaceProduct) => {
    setEditingProduct(product);
    setEditFormData({ ...product });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    updateProduct(editingProduct.id, editFormData);
    setEditingProduct(null);
  };

  const handleDeleteListing = (product: MarketplaceProduct) => {
    showConfirmDialog({
      title: 'Remove Marketplace Listing',
      message: `Are you sure you want to delete listing "${product.name}"? Active buyers will no longer be able to purchase this.`,
      confirmText: 'Delete Listing',
      isDestructive: true,
      onConfirm: () => {
        deleteProduct(product.id);
      },
    });
  };

  const totalValue = (sellerListings || []).reduce((acc, item) => acc + (item?.price || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-stone-900 font-serif">
              Seller Listing Management
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              Seller Account
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">
            Manage your active second-hand wardrobe listings and pricing inventory.
          </p>
        </div>

        <button
          id="seller-add-listing-btn"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Listing</span>
        </button>
      </div>

      {/* Seller Summary Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-stone-100 rounded-xl text-stone-800">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-stone-600">Active Listings</div>
            <div className="text-xl font-bold text-stone-900 font-serif mt-0.5">
              {(sellerListings || []).length} items
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-700">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-stone-600">Total Inventory Value</div>
            <div className="text-xl font-bold text-stone-900 font-serif mt-0.5">
              ${totalValue.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-stone-100 rounded-xl text-stone-800">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-stone-600">Items Sold</div>
            <div className="text-xl font-bold text-stone-900 font-serif mt-0.5">
              {sales?.summary.itemsSold ?? 0} • ${(sales?.summary.revenue ?? 0).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      <SellerSalesPanel sales={sales} onChange={() => { loadSales(); }} />

      {/* Listings Table / Cards */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-stone-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 font-serif">
            Your Marketplace Inventory ({(sellerListings || []).length})
          </h3>
          <span className="text-xs text-stone-600">
            Showing all published items
          </span>
        </div>

        {(sellerListings || []).length === 0 ? (
          <div className="p-12 text-center">
            <Tag className="w-10 h-10 text-stone-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-stone-900 font-serif">
              You haven't listed any pre-loved pieces yet
            </p>
            <p className="text-xs text-stone-600 mt-1 max-w-sm mx-auto">
              Give your unused wardrobe items a second life in our circular fashion community.
            </p>
            <button
              onClick={handleOpenAdd}
              className="mt-4 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold"
            >
              <Plus className="w-4 h-4 inline mr-1" /> Create First Listing
            </button>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {sellerListings.map((item) => (
              <div
                key={item.id}
                id={`seller-listing-row-${item.id}`}
                className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-stone-50/50 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-16 h-20 rounded-xl object-cover border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-xs text-stone-900 truncate">
                        {item.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-stone-800">
                        {item.condition}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50 text-emerald-700">
                        {item.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="text-xs text-stone-600">
                      Category: {item.category} • Size: {item.size} • Colour: {item.colour}
                    </div>
                    <div className="text-xs font-bold text-stone-900 font-serif">
                      ${item.price}{' '}
                      {item.originalPrice && (
                        <span className="text-[11px] text-stone-400 line-through font-sans font-normal">
                          ${item.originalPrice}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Operations */}
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    id={`view-listing-btn-${item.id}`}
                    onClick={() => setViewingProduct(item)}
                    className="p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                    title="View Listing Details"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  <button
                    id={`edit-listing-btn-${item.id}`}
                    onClick={() => handleOpenEdit(item)}
                    className="p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
                    title="Edit Listing Details"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    id={`delete-listing-btn-${item.id}`}
                    onClick={() => handleDeleteListing(item)}
                    className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete Listing"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ----------------- IN-PAGE MODALS ----------------- */}

      {/* ADD LISTING MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 p-1.5 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-stone-900 font-serif mb-1">
              Add Marketplace Listing
            </h3>
            <p className="text-xs text-stone-600 mb-5">
              List a pre-loved garment for sale to the sustainable community.
            </p>

            <form onSubmit={handleCreateListing} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Product Title *
                </label>
                <input
                  id="listing-title-input"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Vintage Herringbone Wool Coat"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Listing Price ($) *
                  </label>
                  <input
                    id="listing-price-input"
                    type="number"
                    required
                    min={1}
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Original Retail Price ($)
                  </label>
                  <input
                    id="listing-orig-price-input"
                    type="number"
                    min={1}
                    value={formData.originalPrice}
                    onChange={(e) => setFormData({ ...formData, originalPrice: Number(e.target.value) })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as ClothingCategory })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                  >
                    {['Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Shoes', 'Accessories'].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Condition *
                  </label>
                  <select
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value as ItemCondition })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                  >
                    {['Like New', 'Excellent', 'Good', 'Fair'].map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Size
                  </label>
                  <input
                    type="text"
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    placeholder="e.g. M / 38 EU"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Colour
                  </label>
                  <input
                    type="text"
                    value={formData.colour}
                    onChange={(e) => setFormData({ ...formData, colour: e.target.value })}
                    placeholder="e.g. Grey, Navy"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Product Photo
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadImage(file).then((imageUrl) => setFormData({ ...formData, imageUrl })).catch((error: Error) => showToast(error.message, 'error')); }}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Description & Item History
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe material, fit, wear details..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-900 focus:bg-white"
                />
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  id="submit-seller-listing-btn"
                  type="submit"
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl shadow-xs"
                >
                  Publish Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW LISTING MODAL */}
      {viewingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-md w-full overflow-hidden relative">
            <button
              onClick={() => setViewingProduct(null)}
              className="absolute top-3.5 right-3.5 z-10 bg-white/90 p-1.5 rounded-full text-stone-600 hover:text-stone-900 shadow-xs"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="aspect-[4/3] bg-stone-100 overflow-hidden relative">
              <img
                src={viewingProduct.imageUrl}
                alt={viewingProduct.name}
                className="w-full h-full object-cover object-center"
              />
              <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-white/95 text-stone-900 shadow-xs">
                {viewingProduct.condition}
              </span>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-xl font-bold text-stone-900 font-serif">
                  {viewingProduct.name}
                </h3>
                <div className="text-lg font-bold text-stone-900 font-serif mt-1">
                  ${viewingProduct.price}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                  <div className="text-[10px] text-stone-600 uppercase font-semibold">Category</div>
                  <div className="font-bold text-stone-900 mt-0.5">{viewingProduct.category}</div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                  <div className="text-[10px] text-stone-600 uppercase font-semibold">Size</div>
                  <div className="font-bold text-stone-900 mt-0.5">{viewingProduct.size}</div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                  <div className="text-[10px] text-stone-600 uppercase font-semibold">Colour</div>
                  <div className="font-bold text-stone-900 mt-0.5">{viewingProduct.colour}</div>
                </div>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                {viewingProduct.description}
              </p>

              <div className="pt-2 flex items-center justify-between">
                <button
                  onClick={() => {
                    handleOpenEdit(viewingProduct);
                    setViewingProduct(null);
                  }}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl"
                >
                  Edit Listing
                </button>
                <button
                  onClick={() => setViewingProduct(null)}
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT LISTING MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              onClick={() => setEditingProduct(null)}
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 p-1.5 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-stone-900 font-serif mb-1">
              Edit Marketplace Listing
            </h3>
            <p className="text-xs text-stone-600 mb-5">
              Update pricing or attributes for "{editingProduct.name}".
            </p>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Product Title
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.name || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    required
                    value={editFormData.price || 0}
                    onChange={(e) => setEditFormData({ ...editFormData, price: Number(e.target.value) })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Condition
                  </label>
                  <select
                    value={editFormData.condition || 'Excellent'}
                    onChange={(e) => setEditFormData({ ...editFormData, condition: e.target.value as ItemCondition })}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:bg-white"
                  >
                    {['Like New', 'Excellent', 'Good', 'Fair'].map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editFormData.description || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-900 focus:bg-white"
                />
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
