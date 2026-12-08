import React from 'react';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ShoppingCartView: React.FC = () => {
  const {
    cart,
    removeFromCart,
    updateCartQuantity,
    cartTotal,
    cartCount,
    setActiveView,
    showConfirmDialog,
  } = useApp();

  const shippingFee = cartTotal > 150 ? 0 : 12;
  const finalTotal = cartTotal + ((cart || []).length > 0 ? shippingFee : 0);

  const handleRemove = (productId: string, name: string) => {
    showConfirmDialog({
      title: 'Remove Item from Bag',
      message: `Are you sure you want to remove "${name}" from your shopping bag?`,
      confirmText: 'Remove',
      isDestructive: true,
      onConfirm: () => {
        removeFromCart(productId);
      },
    });
  };

  if ((cart || []).length === 0) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl p-12 text-center border border-stone-200 shadow-sm space-y-4 my-8">
        <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-stone-900 font-serif">
          Your shopping bag is empty
        </h2>
        <p className="text-xs text-stone-600 max-w-sm mx-auto">
          Explore curated pre-loved luxury and capsule essentials in our sustainable circular marketplace.
        </p>
        <button
          id="cart-browse-marketplace-btn"
          onClick={() => setActiveView('marketplace')}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer"
        >
          <span>Browse Marketplace</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Shopping Bag
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            {cartCount} pre-loved sustainable item{cartCount === 1 ? '' : 's'} in your bag
          </p>
        </div>
        <button
          onClick={() => setActiveView('marketplace')}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
        >
          ← Continue Shopping
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Line Items List */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden divide-y divide-stone-100">
          {(cart || []).filter((item) => Boolean(item && item.product)).map(({ product, quantity }) => (
            <div
              key={product.id}
              className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-20 h-24 sm:w-24 sm:h-28 rounded-xl object-cover border border-stone-200 shrink-0"
                />

                <div className="space-y-1.5 min-w-0">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-stone-800 uppercase tracking-wider">
                    {product.condition}
                  </span>
                  <h3 className="font-semibold text-xs sm:text-sm text-stone-900 line-clamp-1">
                    {product.name}
                  </h3>
                  <div className="text-xs text-stone-600">
                    Seller: {product.sellerName} • Size: {product.size} • {product.colour}
                  </div>
                  <div className="text-xs font-bold text-stone-900 font-serif">
                    ${product.price} each
                  </div>
                </div>
              </div>

              {/* Quantity controls & Line total */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                <div className="text-sm font-bold text-stone-900 font-serif">
                  ${product.price * quantity}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center border border-stone-200 rounded-xl bg-stone-50 overflow-hidden">
                    <button
                      id={`cart-qty-minus-${product.id}`}
                      onClick={() => updateCartQuantity(product.id, quantity - 1)}
                      className="p-1.5 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                      title="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 text-xs font-bold text-stone-900">
                      {quantity}
                    </span>
                    <button
                      id={`cart-qty-plus-${product.id}`}
                      onClick={() => updateCartQuantity(product.id, quantity + 1)}
                      className="p-1.5 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                      title="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    id={`cart-remove-item-${product.id}`}
                    onClick={() => handleRemove(product.id, product.name)}
                    className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary & Proceed to Checkout */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
          <h3 className="text-base font-bold text-stone-900 font-serif">
            Order Summary
          </h3>

          <div className="space-y-3 text-xs divide-y divide-stone-100">
            <div className="flex justify-between text-stone-600">
              <span>Items Subtotal</span>
              <span className="font-semibold text-stone-900">${cartTotal}</span>
            </div>

            <div className="flex justify-between text-stone-600 pt-2">
              <span>Sustainable Carbon-Neutral Delivery</span>
              <span className="font-semibold text-stone-900">
                {shippingFee === 0 ? (
                  <span className="text-emerald-700 font-bold">FREE</span>
                ) : (
                  `$${shippingFee}`
                )}
              </span>
            </div>

            <div className="flex justify-between text-stone-600 pt-2">
              <span>Estimated Circular Tax</span>
              <span className="font-semibold text-stone-900">$0.00</span>
            </div>

            <div className="flex justify-between text-sm font-bold text-stone-900 pt-3 font-serif">
              <span>Total Amount</span>
              <span className="text-lg">${finalTotal}</span>
            </div>
          </div>

          {shippingFee > 0 && (
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-600">
              Add <span className="font-bold text-stone-900">${150 - cartTotal}</span> more to unlock free carbon-neutral shipping!
            </div>
          )}

          <button
            id="proceed-to-checkout-btn"
            onClick={() => setActiveView('checkout')}
            className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="space-y-2 pt-2 border-t border-stone-100 text-[11px] text-stone-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>100% Authentic quality guaranteed</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-stone-500" />
              <span>Direct tracked shipping from verified sellers</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
