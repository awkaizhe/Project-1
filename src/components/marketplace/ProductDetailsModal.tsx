import React from 'react';
import {
  X,
  ShoppingBag,
  Heart,
  ShieldCheck,
  RotateCcw,
  Truck,
  Sparkles,
  Tag,
  Store,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MarketplaceProduct } from '../../types';
import { Avatar } from '../common/Avatar';

interface ProductDetailsModalProps {
  product: MarketplaceProduct | null;
  onClose: () => void;
}

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  product,
  onClose,
}) => {
  const { addToCart, toggleWishlist, isInWishlist, setActiveView } = useApp();

  if (!product) return null;

  const isFavorited = isInWishlist(product.id);

  const handleBuyNow = () => {
    addToCart(product, 1);
    onClose();
    setActiveView('cart');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto relative">
        <button
          id="close-product-modal-btn"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 bg-white/90 p-2 rounded-full text-stone-600 hover:text-stone-900 shadow-md backdrop-blur-xs transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Large Image Column */}
          <div className="relative aspect-[3/4] md:aspect-auto md:h-full bg-stone-100 overflow-hidden">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute top-3 left-3 flex flex-col gap-1.5">
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-white/95 text-stone-900 shadow-xs backdrop-blur-xs">
                {product.condition}
              </span>
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-stone-900/90 text-white shadow-xs backdrop-blur-xs">
                {product.category}
              </span>
            </div>
          </div>

          {/* Details Column */}
          <div className="p-6 md:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Seller pill */}
              <div className="flex items-center gap-2.5 pb-2 border-b border-stone-100">
                <Avatar src={product.sellerAvatar} name={product.sellerName} className="w-7 h-7 rounded-full" />
                <div className="text-xs">
                  <span className="font-semibold text-stone-900">{product.sellerName}</span>
                  <div className="flex items-center gap-1 text-[11px] text-stone-600">
                    <ShieldCheck className="w-3 h-3 text-emerald-700" />
                    <span>Verified Seller</span>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-bold text-stone-900 font-serif leading-snug">
                  {product.name}
                </h2>
                <div className="flex items-baseline gap-3 mt-2">
                  <span className="text-2xl font-bold text-stone-900 font-serif">
                    ${product.price}
                  </span>
                  {product.originalPrice && (
                    <span className="text-sm text-stone-400 line-through">
                      ${product.originalPrice}
                    </span>
                  )}
                  {product.originalPrice && (
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      Save {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                    </span>
                  )}
                </div>
              </div>

              {/* Attributes grid */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                  <span className="text-[10px] text-stone-600 uppercase font-semibold">Size</span>
                  <div className="font-bold text-stone-900 mt-0.5">{product.size}</div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                  <span className="text-[10px] text-stone-600 uppercase font-semibold">Colour</span>
                  <div className="font-bold text-stone-900 mt-0.5">{product.colour}</div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                  <span className="text-[10px] text-stone-600 uppercase font-semibold">Condition</span>
                  <div className="font-bold text-stone-900 mt-0.5">{product.condition}</div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">
                  Item Description
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Sustainable Trust Guarantee */}
              <div className="space-y-1.5 pt-2 border-t border-stone-100 text-[11px] text-stone-600">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>Quality inspected & circular economy verified</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  <span>Carbon-neutral sustainable shipping</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-4 border-t border-stone-100">
              <div className="flex gap-2">
                <button
                  id="modal-add-to-cart-btn"
                  onClick={() => addToCart(product, 1)}
                  className="flex-1 py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
                </button>

                <button
                  id="modal-wishlist-toggle-btn"
                  onClick={() => toggleWishlist(product.id)}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    isFavorited
                      ? 'bg-rose-50 border-rose-200 text-rose-600'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
                  title={isFavorited ? 'Remove from Wishlist' : 'Add to Wishlist'}
                >
                  <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-600' : ''}`} />
                </button>
              </div>

              <button
                id="modal-buy-now-btn"
                onClick={handleBuyNow}
                className="w-full py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Instant Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
