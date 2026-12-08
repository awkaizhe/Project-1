import React from 'react';
import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowRight,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductDetailsModal } from './ProductDetailsModal';

export const WishlistView: React.FC = () => {
  const {
    wishlist,
    marketplaceProducts,
    toggleWishlist,
    addToCart,
    selectedProduct,
    setSelectedProduct,
    setActiveView,
  } = useApp();

  const wishlistedItems = (marketplaceProducts || []).filter((p) =>
    (wishlist || []).includes(p.id)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Saved Wishlist Items
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            {(wishlistedItems || []).length} curated pre-loved garment{(wishlistedItems || []).length === 1 ? '' : 's'} saved for later
          </p>
        </div>

        <button
          onClick={() => setActiveView('marketplace')}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
        >
          Explore More Marketplace Listings →
        </button>
      </div>

      {(wishlistedItems || []).length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 shadow-sm space-y-4 my-8 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-400 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-stone-900 font-serif">
            Your wishlist is empty
          </h3>
          <p className="text-xs text-stone-600 max-w-sm mx-auto">
            Tap the heart icon on any pre-loved marketplace piece to save it here for later.
          </p>
          <button
            onClick={() => setActiveView('marketplace')}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
          >
            <span>Browse Marketplace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {(wishlistedItems || []).map((product) => (
            <div
              key={product.id}
              className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div
                className="relative aspect-[3/4] bg-stone-100 overflow-hidden cursor-pointer"
                onClick={() => setSelectedProduct(product)}
              >
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />

                <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-white/95 text-stone-800 shadow-xs">
                    {product.condition}
                  </span>
                </div>

                <button
                  id={`remove-wishlist-btn-${product.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(product.id);
                  }}
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 shadow-xs transition-colors cursor-pointer"
                  title="Remove from wishlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-[11px] text-stone-600 mb-1">
                    {product.sellerName} • Size {product.size}
                  </div>
                  <h3
                    onClick={() => setSelectedProduct(product)}
                    className="font-medium text-xs text-stone-900 line-clamp-2 hover:text-emerald-700 cursor-pointer"
                  >
                    {product.name}
                  </h3>
                </div>

                <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-stone-900 font-serif">
                      ${product.price}
                    </span>
                    {product.originalPrice && (
                      <span className="ml-1.5 text-[11px] text-stone-400 line-through">
                        ${product.originalPrice}
                      </span>
                    )}
                  </div>

                  <button
                    id={`wishlist-move-to-cart-${product.id}`}
                    onClick={() => {
                      addToCart(product, 1);
                      toggleWishlist(product.id);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white hover:bg-stone-800 text-xs font-semibold transition-colors cursor-pointer"
                    title="Move to Bag"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>Move to Bag</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedProduct && (
        <ProductDetailsModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
};
