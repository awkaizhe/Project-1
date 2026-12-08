import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  CreditCard,
  Truck,
  CheckCircle2,
  Lock,
  ShoppingBag,
  MapPin,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import type { SavedAddress } from '../account/AddressBook';

type PaymentId = 'card' | 'banking' | 'ewallet' | 'cod';
const BANKS = ['Maybank2u', 'CIMB Clicks', 'Public Bank', 'RHB Now', 'Hong Leong Connect', 'Bank Islam'];
const WALLETS = ["Touch 'n Go eWallet", 'GrabPay', 'Boost', 'ShopeePay'];
const field = 'w-full bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs text-stone-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-400';
const digits = (v: string) => v.replace(/\D/g, '');
const formatCard = (v: string) => digits(v).slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
const formatExpiry = (v: string) => { const d = digits(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
const cardBrand = (number: string) => { const d = digits(number); if (/^4/.test(d)) return 'Visa'; if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard'; if (/^3[47]/.test(d)) return 'Amex'; return 'Card'; };

export const CheckoutView: React.FC = () => {
  const {
    cart,
    cartTotal,
    placeOrder,
    currentUser,
    setActiveView,
    showToast,
  } = useApp();

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string>('new'); // saved address id, or 'new'
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [deliveryInfo, setDeliveryInfo] = useState({
    fullName: currentUser.name || '',
    address: '',
    city: '',
    postalCode: '',
    country: 'Malaysia',
    phone: currentUser.phone || '', // same number as the profile
    instructions: '',
  });

  // Load the saved addresses and pre-select the default one.
  useEffect(() => {
    api<SavedAddress[]>('/api/addresses').then((list) => {
      setAddresses(list);
      const preferred = list.find((a) => a.isDefault) || list[0];
      if (preferred) setSelectedAddress(preferred.id);
    }).catch(() => {});
  }, []);
  useEffect(() => { setDeliveryInfo((d) => (d.phone ? d : { ...d, phone: currentUser.phone || '' })); }, [currentUser.phone]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentId>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [bank, setBank] = useState(BANKS[0]);
  const [bankUser, setBankUser] = useState('');
  const [bankPassword, setBankPassword] = useState('');
  const [wallet, setWallet] = useState(WALLETS[0]);
  const [walletPhone, setWalletPhone] = useState(currentUser.phone || '');
  const [walletPin, setWalletPin] = useState('');
  const [codAgree, setCodAgree] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [otp, setOtp] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<{ id: string; total: number; to: string } | null>(null);

  const shippingFee = cartTotal > 150 ? 0 : 12;
  const finalTotal = cartTotal + ((cart || []).length > 0 ? shippingFee : 0);
  const saved = addresses.find((a) => a.id === selectedAddress);

  // Returns an error message, or '' when the demo payment details are acceptable.
  const validatePayment = (): string => {
    if (paymentMethod === 'card') {
      const n = digits(cardNumber);
      if (n.length < 13 || n.length > 19) return 'Enter a card number with 13 to 19 digits (demo: 4242 4242 4242 4242).';
      if (cardName.trim().length < 2) return 'Enter the name shown on the card.';
      const m = /^(\d{2})\/(\d{2})$/.exec(cardExpiry);
      if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return 'Enter the expiry date as MM/YY.';
      if (new Date(2000 + Number(m[2]), Number(m[1]), 1) <= new Date()) return 'This card has expired. Use a future expiry date.';
      if (!/^\d{3,4}$/.test(cardCvc)) return 'Enter the 3 or 4 digit CVV.';
    } else if (paymentMethod === 'banking') {
      if (bankUser.trim().length < 3) return 'Enter your online banking username (demo: any text).';
      if (bankPassword.length < 4) return 'Enter your online banking password (demo: at least 4 characters).';
    } else if (paymentMethod === 'ewallet') {
      if (digits(walletPhone).length < 7) return 'Enter the phone number linked to your e-wallet.';
      if (!/^\d{6}$/.test(walletPin)) return 'Enter your 6 digit e-wallet PIN (demo: any 6 digits).';
    } else if (!codAgree) return 'Please confirm that you will pay in cash on delivery.';
    return '';
  };
  const paymentLabel = () => paymentMethod === 'card' ? `Credit/Debit Card (${cardBrand(cardNumber)} •••• ${digits(cardNumber).slice(-4)})`
    : paymentMethod === 'banking' ? `Online Banking (${bank})` : paymentMethod === 'ewallet' ? `E-Wallet (${wallet})` : 'Cash on Delivery';

  const finishOrder = async () => {
    const target = saved
      ? { fullName: saved.fullName, address: saved.address, city: saved.city, postalCode: saved.postalCode, country: saved.country }
      : { fullName: deliveryInfo.fullName, address: deliveryInfo.address, city: deliveryInfo.city, postalCode: deliveryInfo.postalCode, country: deliveryInfo.country };
    if (!saved && saveNewAddress) {
      try { await api('/api/addresses', { method: 'POST', body: JSON.stringify({ label: addresses.length ? 'Address ' + (addresses.length + 1) : 'Home', ...target, address: target.address, isDefault: addresses.length === 0 }) }); } catch { /* the order itself still goes ahead */ }
    }
    setIsSubmitting(true);
    // Simulate swift secure transaction processing
    setTimeout(() => {
      const order = placeOrder({ ...target, phone: deliveryInfo.phone }, paymentLabel());
      setIsSubmitting(false); setOtpOpen(false);
      // Card, password and PIN values live only in this component and are never sent to the server.
      setCardNumber(''); setCardCvc(''); setBankPassword(''); setWalletPin(''); setOtp('');
      if (order) setCompletedOrder({ id: order.id, total: order.totalAmount, to: `${target.fullName}, ${target.city}` });
    }, 1000);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saved && (!deliveryInfo.fullName.trim() || !deliveryInfo.address.trim() || !deliveryInfo.city.trim() || !deliveryInfo.postalCode.trim())) {
      showToast('Please complete all required shipping fields', 'error');
      return;
    }
    if (digits(deliveryInfo.phone).length < 7) { showToast('Enter a valid phone number (you can set it in your Profile).', 'error'); return; }
    const problem = validatePayment();
    if (problem) { showToast(problem, 'error'); return; }
    if (paymentMethod === 'cod') void finishOrder(); else { setOtp(''); setOtpOpen(true); }
  };

  // SUCCESS CONFIRMATION STATE
  if (completedOrder) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl p-8 sm:p-10 border border-stone-200 shadow-sm text-center space-y-6 my-8">
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto ring-8 ring-emerald-50/50">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            Order Confirmed (Simulated)
          </span>
          <h2 className="text-2xl font-bold text-stone-900 font-serif">
            Thank you for supporting circular fashion!
          </h2>
          <p className="text-xs text-stone-600 max-w-md mx-auto">
            Your sustainable purchase has been confirmed. The verified seller has been notified to package your garment.
          </p>
        </div>

        <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 text-left space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-600">Order Reference:</span>
            <span className="font-mono font-bold text-stone-900">{completedOrder.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-600">Total Paid (Simulated):</span>
            <span className="font-bold text-stone-900 font-serif">${completedOrder.total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-600">Delivery To:</span>
            <span className="text-stone-900 truncate max-w-[240px]">
              {completedOrder.to}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            id="view-orders-after-checkout-btn"
            onClick={() => setActiveView('order-history')}
            className="flex-1 py-3 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer"
          >
            View My Orders
          </button>
          <button
            onClick={() => setActiveView('marketplace')}
            className="flex-1 py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-all cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  if ((cart || []).length === 0) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-2xl p-8 text-center border border-stone-200 shadow-sm space-y-4 my-8">
        <ShoppingBag className="w-10 h-10 text-stone-300 mx-auto" />
        <h3 className="text-lg font-bold text-stone-900 font-serif">
          No items to checkout
        </h3>
        <p className="text-xs text-stone-600">
          Your shopping cart is currently empty.
        </p>
        <button
          onClick={() => setActiveView('marketplace')}
          className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-semibold"
        >
          Browse Marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-stone-900 font-serif">
          Secure Sustainable Checkout
        </h2>
        <p className="text-xs text-stone-600 mt-0.5">
          Simulated checkout experience for academic & demonstration evaluation.
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Delivery & Payment Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Address */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-stone-100 font-serif font-bold text-stone-900 text-sm">
              <Truck className="w-4 h-4 text-stone-700" />
              <span>1. Delivery Destination</span>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {addresses.map((a) => (
                  <button key={a.id} type="button" onClick={() => setSelectedAddress(a.id)} className={`text-left rounded-xl border p-3 text-xs transition-all ${selectedAddress === a.id ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900' : 'border-stone-200 hover:bg-stone-50'}`}>
                    <span className="flex items-center justify-between gap-2"><b className="text-stone-900 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{a.label}</b>{a.isDefault && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-stone-900 text-white">Default</span>}</span>
                    <span className="block text-stone-800 mt-1">{a.fullName}</span>
                    <span className="block text-stone-600">{a.address}, {a.postalCode} {a.city}, {a.country}</span>
                  </button>
                ))}
                <button type="button" onClick={() => setSelectedAddress('new')} className={`rounded-xl border border-dashed p-3 text-xs font-semibold ${selectedAddress === 'new' ? 'border-stone-900 text-stone-900 bg-stone-50' : 'border-stone-300 text-stone-600 hover:bg-stone-50'}`}>+ Use a new address</button>
              </div>
            )}

            <div className="space-y-3">
              {!saved && (<>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Recipient Full Name *</label>
                  <input id="checkout-name-input" type="text" required value={deliveryInfo.fullName} onChange={(e) => setDeliveryInfo({ ...deliveryInfo, fullName: e.target.value })} className={field} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Street Address *</label>
                  <input id="checkout-address-input" type="text" required value={deliveryInfo.address} onChange={(e) => setDeliveryInfo({ ...deliveryInfo, address: e.target.value })} className={field} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">City *</label>
                    <input id="checkout-city-input" type="text" required value={deliveryInfo.city} onChange={(e) => setDeliveryInfo({ ...deliveryInfo, city: e.target.value })} className={field} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Postal Code *</label>
                    <input id="checkout-postal-input" type="text" required value={deliveryInfo.postalCode} onChange={(e) => setDeliveryInfo({ ...deliveryInfo, postalCode: e.target.value })} className={field} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Country</label>
                  <input type="text" value={deliveryInfo.country} onChange={(e) => setDeliveryInfo({ ...deliveryInfo, country: e.target.value })} className={field} />
                </div>
                <label className="flex items-center gap-2 text-xs text-stone-700"><input type="checkbox" checked={saveNewAddress} onChange={(e) => setSaveNewAddress(e.target.checked)} />Save this address to my profile</label>
              </>)}

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Phone Number * <span className="font-normal text-stone-500">(from your profile)</span></label>
                <input id="checkout-phone-input" type="tel" required value={deliveryInfo.phone} onChange={(e) => setDeliveryInfo({ ...deliveryInfo, phone: e.target.value })} className={field} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Delivery Notes</label>
                <input type="text" value={deliveryInfo.instructions} onChange={(e) => setDeliveryInfo({ ...deliveryInfo, instructions: e.target.value })} placeholder="Gate code, safe place, etc." className={field} />
              </div>
            </div>
          </div>

          {/* Payment Method (Simulated) */}
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2 font-serif font-bold text-stone-900 text-sm">
                <CreditCard className="w-4 h-4 text-stone-700" />
                <span>2. Payment Method (Demo)</span>
              </div>
              <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
                Sandbox Mode
              </span>
            </div>

            {/* Payment Method Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                { id: 'card', label: 'Credit / Debit Card' },
                { id: 'banking', label: 'Online Banking' },
                { id: 'ewallet', label: 'E-Wallet' },
                { id: 'cod', label: 'Cash on Delivery' },
              ] as { id: PaymentId; label: string }[]).map((m) => (
                <button key={m.id} id={`pay-${m.id}`} type="button" onClick={() => setPaymentMethod(m.id)} className={`p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${paymentMethod === m.id ? 'border-stone-900 bg-stone-900 text-white shadow-xs' : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'}`}>{m.label}</button>
              ))}
            </div>

            {paymentMethod === 'card' && (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Card Number * <span className="font-normal text-stone-500">({cardBrand(cardNumber)} - demo: 4242 4242 4242 4242)</span></label>
                  <input id="card-number" inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012 3456" value={cardNumber} onChange={(e) => setCardNumber(formatCard(e.target.value))} className={`${field} font-mono`} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Name on Card *</label>
                  <input id="card-name" autoComplete="off" placeholder="AS SHOWN ON CARD" value={cardName} onChange={(e) => setCardName(e.target.value)} className={field} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Expiry Date *</label>
                    <input id="card-expiry" inputMode="numeric" autoComplete="off" placeholder="MM/YY" value={cardExpiry} onChange={(e) => setCardExpiry(formatExpiry(e.target.value))} className={`${field} font-mono`} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">CVC / CVV *</label>
                    <input id="card-cvc" type="password" inputMode="numeric" autoComplete="off" maxLength={4} placeholder="•••" value={cardCvc} onChange={(e) => setCardCvc(digits(e.target.value))} className={`${field} font-mono`} />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'banking' && (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Select Bank *</label>
                  <select id="bank-select" value={bank} onChange={(e) => setBank(e.target.value)} className={field}>{BANKS.map((b) => <option key={b}>{b}</option>)}</select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Username *</label>
                    <input id="bank-user" autoComplete="off" value={bankUser} onChange={(e) => setBankUser(e.target.value)} placeholder="Demo: any text" className={field} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Password *</label>
                    <input id="bank-password" type="password" autoComplete="off" value={bankPassword} onChange={(e) => setBankPassword(e.target.value)} placeholder="Demo: 4+ characters" className={field} />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'ewallet' && (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Select E-Wallet *</label>
                  <select id="wallet-select" value={wallet} onChange={(e) => setWallet(e.target.value)} className={field}>{WALLETS.map((w) => <option key={w}>{w}</option>)}</select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Linked Phone Number *</label>
                    <input id="wallet-phone" type="tel" value={walletPhone} onChange={(e) => setWalletPhone(e.target.value)} className={field} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">6-digit PIN *</label>
                    <input id="wallet-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={walletPin} onChange={(e) => setWalletPin(digits(e.target.value))} placeholder="Demo: any 6 digits" className={`${field} font-mono`} />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'cod' && (
              <div className="pt-2">
                <label className="flex items-start gap-2 text-xs text-stone-700 bg-stone-50 border border-stone-200 rounded-xl p-3">
                  <input id="cod-agree" type="checkbox" className="mt-0.5" checked={codAgree} onChange={(e) => setCodAgree(e.target.checked)} />
                  <span>I will pay <b>${finalTotal}</b> in cash to the courier when my order is delivered. *</span>
                </label>
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-stone-500 pt-1">
              <Lock className="w-3.5 h-3.5 text-stone-400" />
              <span>Simulated SSL encrypted checkout. No real financial charges occur.</span>
            </div>
          </div>
        </div>

        {/* Right: Order Review & Place Order CTA */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
          <h3 className="text-base font-bold text-stone-900 font-serif pb-2 border-b border-stone-100">
            Order Review ({(cart || []).length} item{(cart || []).length === 1 ? '' : 's'})
          </h3>

          {/* Mini Items List */}
          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {(cart || []).filter((item) => Boolean(item && item.product)).map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center justify-between text-xs gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-10 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-stone-900 truncate">
                      {product.name}
                    </div>
                    <div className="text-[11px] text-stone-600">
                      Qty {quantity} • Size {product.size}
                    </div>
                  </div>
                </div>
                <span className="font-bold text-stone-900 font-serif shrink-0">
                  ${product.price * quantity}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-stone-100 text-xs divide-y divide-stone-100">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="font-semibold text-stone-900">${cartTotal}</span>
            </div>
            <div className="flex justify-between text-stone-600 pt-2">
              <span>Carbon-Neutral Shipping</span>
              <span className="font-semibold text-stone-900">
                {shippingFee === 0 ? 'FREE' : `$${shippingFee}`}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-stone-900 pt-3 font-serif">
              <span>Total Price</span>
              <span className="text-lg">${finalTotal}</span>
            </div>
          </div>

          <button
            id="place-order-submit-btn"
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <span>Processing payment...</span>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Place Order (${finalTotal})</span>
              </>
            )}
          </button>
        </div>
      </form>

      {otpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-sm w-full p-6 relative space-y-4">
            <button type="button" onClick={() => !isSubmitting && setOtpOpen(false)} className="absolute top-4 right-4"><X className="w-5 h-5" /></button>
            <div className="flex items-center gap-2 font-serif font-bold text-stone-900"><Lock className="w-4 h-4" />Verify your payment</div>
            <p className="text-xs text-stone-600">A 6-digit verification code was "sent" to {deliveryInfo.phone || 'your phone'}. Demo mode: enter any 6 digits (for example 123456).</p>
            <input id="otp-input" autoFocus inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(digits(e.target.value))} placeholder="••••••" className={`${field} text-center text-lg tracking-[0.5em] font-mono`} />
            <button id="otp-confirm-btn" type="button" disabled={otp.length !== 6 || isSubmitting} onClick={() => void finishOrder()} className="w-full py-3 bg-stone-900 text-white text-xs font-semibold rounded-xl disabled:opacity-40">{isSubmitting ? 'Processing payment...' : `Confirm payment ($${finalTotal})`}</button>
          </div>
        </div>
      )}
    </div>
  );
};
