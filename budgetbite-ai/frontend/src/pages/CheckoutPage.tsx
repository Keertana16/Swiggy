import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  CreditCard,
  Smartphone,
  Banknote,
  Tag,
  AlertTriangle,
  LifeBuoy,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useBudget } from '../context/BudgetContext';
import { useToast } from '../context/ToastContext';
import { ExclusiveBadge, VegDot } from '../components/ExclusiveBadge';
import { BudgetRescueModal } from '../components/BudgetRescueModal';

interface Address {
  id: string;
  label: string;
  fullAddress: string;
  landmark: string;
  area: string;
  isDefault: boolean;
}

export const CheckoutPage: React.FC = () => {
  const {
    cartData,
    updateCartItemQty,
    removeCartItem,
    applyCoupon,
    refreshCart,
    refreshBudget,
  } = useBudget();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: '', fullAddress: '', area: 'Campus Area' });

  const [paymentMethod, setPaymentMethod] = useState('UPI_SIMULATED');
  const [couponInput, setCouponInput] = useState('');
  const [placing, setPlacing] = useState(false);
  const [showRescue, setShowRescue] = useState(false);

  const loadAddresses = () => {
    api
      .get<{ addresses: Address[] }>('/addresses')
      .then((res) => {
        setAddresses(res.data.addresses);
        const def = res.data.addresses.find((a) => a.isDefault) || res.data.addresses[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadAddresses();
    refreshCart();
  }, []);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{ address: Address }>('/addresses', {
        ...newAddr,
        isDefault: true,
      });
      setNewAddr({ label: '', fullAddress: '', area: 'Campus Area' });
      setShowNewAddress(false);
      loadAddresses();
      setSelectedAddressId(res.data.address.id);
      showToast('Delivery address saved!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      const res = await api.post<{ order: { id: string; orderNumber: string } }>('/orders', {
        addressId: selectedAddressId || undefined,
        paymentMethod,
      });
      await Promise.all([refreshCart(), refreshBudget()]);
      showToast(
        `Simulated order ${res.data.order.orderNumber} confirmed! Budget updated.`,
        'success'
      );
      navigate(`/orders/${res.data.order.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not place order'), 'error');
    } finally {
      setPlacing(false);
    }
  };

  const items = cartData?.cart.items || [];
  const bill = cartData?.bill;
  const budgetCheck = cartData?.budgetCheck;

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center shadow-soft border border-orange-100 max-w-xl mx-auto">
        <h2 className="font-display font-bold text-2xl text-[#172337]">Your cart is empty</h2>
        <p className="text-sm text-slate-500 mt-2">
          Add dishes from Explore Food, AI Meal Planner, or Ask Budget AI to check out.
        </p>
        <Link
          to="/explore"
          className="mt-5 inline-block px-6 py-3 rounded-xl bg-[#FC8019] text-white font-bold text-sm"
        >
          Browse Campus Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337]">
          Cart &amp; Simulated Checkout
        </h1>
        <p className="text-sm text-slate-600">
          Review your actual payable bill breakdown. Spending updates only after order confirmation.
        </p>
      </div>

      {/* Smart Budget Rescue Banner (Feature 4) */}
      {budgetCheck?.exceedsRemainingBudget && (
        <div className="p-5 rounded-3xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <ExclusiveBadge label="Smart Budget Rescue Triggered" className="mb-1" />
              <div className="font-bold text-base">{budgetCheck.warningMessage}</div>
              <p className="text-xs text-amber-800 mt-0.5">
                Compare cheaper dishes, apply student coupons, or switch to a lower-fee campus spot.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowRescue(true)}
            className="px-5 py-2.5 rounded-xl bg-[#172337] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 shrink-0"
          >
            <LifeBuoy className="w-4 h-4 text-[#FC8019]" />
            Find meals within my budget
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Delivery Address + Payment Simulation */}
        <div className="lg:col-span-7 space-y-5">
          {/* Address Selector */}
          <div className="bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#172337] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#FC8019]" />
                Select Delivery Location
              </h2>
              <button
                onClick={() => setShowNewAddress(!showNewAddress)}
                className="text-xs font-bold text-[#FC8019] hover:underline"
              >
                + Add Address
              </button>
            </div>

            {showNewAddress && (
              <form
                onSubmit={handleAddAddress}
                className="p-4 rounded-2xl bg-[#FFF9F3] border border-orange-100 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newAddr.label}
                    onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                    placeholder="Label (e.g. Hostel Block C)"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={newAddr.area}
                    onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })}
                    placeholder="Area"
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={newAddr.fullAddress}
                  onChange={(e) => setNewAddr({ ...newAddr, fullAddress: e.target.value })}
                  placeholder="Room / Building / Landmark"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-bold"
                >
                  Save Address
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => setSelectedAddressId(addr.id)}
                  className={`text-left p-3.5 rounded-2xl border transition ${
                    selectedAddressId === addr.id
                      ? 'bg-orange-50 border-[#FC8019] shadow-sm'
                      : 'bg-white border-slate-200 hover:border-orange-200'
                  }`}
                >
                  <div className="font-bold text-xs text-[#172337]">{addr.label}</div>
                  <div className="text-xs text-slate-600 mt-1">{addr.fullAddress}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Payment Simulation */}
          <div className="bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#172337]">
                Payment Method (Simulated)
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                DEMO ONLY • NO REAL CHARGE
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'UPI_SIMULATED', label: 'Student UPI (Demo)', icon: Smartphone },
                { id: 'CARD_SIMULATED', label: 'Debit Card (Demo)', icon: CreditCard },
                { id: 'COD_SIMULATED', label: 'Pay on Delivery', icon: Banknote },
              ].map((pm) => {
                const Icon = pm.icon;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs font-bold transition ${
                      paymentMethod === pm.id
                        ? 'bg-[#172337] text-white border-[#172337]'
                        : 'bg-[#FFF9F3] text-[#172337] border-orange-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#FC8019]" />
                    <span>{pm.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
              BudgetBite AI never collects real card numbers or processes real payments in demo mode.
            </p>
          </div>
        </div>

        {/* Right: Cart Items, Coupons & Full Bill Breakdown */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-card border border-orange-100 space-y-4 h-fit">
          <div>
            <h2 className="font-display font-bold text-lg text-[#172337]">
              {cartData?.cart.restaurant?.name}
            </h2>
            <p className="text-xs text-slate-500">
              Estimated delivery in {cartData?.cart.restaurant?.deliveryTimeMins} mins
            </p>
          </div>

          <div className="space-y-3 border-y border-slate-100 py-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <VegDot isVeg={item.isVeg} />
                    <span className="font-semibold text-sm text-[#172337] truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">₹{item.unitPrice} each</div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center border border-orange-200 rounded-lg bg-orange-50">
                    <button
                      onClick={() => updateCartItemQty(item.id, item.quantity - 1)}
                      className="p-1 text-[#FC8019]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 text-xs font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateCartItemQty(item.id, item.quantity + 1)}
                      className="p-1 text-[#FC8019]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-bold text-xs w-12 text-right">₹{item.lineTotal}</span>
                  <button
                    onClick={() => removeCartItem(item.id)}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Coupon Box */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter coupon (STUDENT10, HOSTEL25, FREEDEL)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold uppercase"
              />
              <button
                onClick={() => couponInput.trim() && applyCoupon(couponInput.trim())}
                className="px-4 py-2 rounded-xl bg-[#172337] text-white text-xs font-bold"
              >
                Apply
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cartData?.availableCoupons.map((c) => (
                <button
                  key={c.code}
                  onClick={() =>
                    applyCoupon(cartData.cart.couponCode === c.code ? null : c.code)
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    cartData.cart.couponCode === c.code
                      ? 'bg-[#16A34A] text-white border-[#16A34A]'
                      : 'bg-[#FFF9F3] text-slate-700 border-orange-100'
                  }`}
                >
                  <Tag className="w-3 h-3" /> {c.code}
                </button>
              ))}
            </div>
          </div>

          {/* Bill Breakdown */}
          {bill && (
            <div className="p-4 rounded-2xl bg-[#FFF9F3] border border-orange-100 space-y-2 text-xs">
              <div className="font-bold text-sm text-[#172337]">Actual Payable Bill</div>
              <div className="flex justify-between text-slate-600">
                <span>Item Subtotal</span>
                <span>₹{bill.itemsSubtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee</span>
                <span>₹{bill.deliveryFee}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform Fee</span>
                <span>₹{bill.platformFee}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Packaging Charge</span>
                <span>₹{bill.packagingFee}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST (5%)</span>
                <span>₹{bill.taxes}</span>
              </div>
              {bill.discount > 0 && (
                <div className="flex justify-between text-[#16A34A] font-bold">
                  <span>Coupon Discount ({bill.couponCode})</span>
                  <span>-₹{bill.discount}</span>
                </div>
              )}
              <div className="border-t border-orange-200 pt-2 flex justify-between font-display font-bold text-base text-[#172337]">
                <span>To Pay</span>
                <span className="text-[#FC8019]">₹{bill.totalAmount}</span>
              </div>
            </div>
          )}

          <button
            onClick={handlePlaceOrder}
            disabled={placing}
            className="w-full py-3.5 rounded-2xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>{placing ? 'Confirming Order...' : `Confirm Simulated Order • ₹${bill?.totalAmount}`}</span>
          </button>
        </div>
      </div>

      {showRescue && cartData && (
        <BudgetRescueModal
          isOpen={showRescue}
          onClose={() => setShowRescue(false)}
          targetBudget={Math.max(0, cartData.budgetCheck.remainingToday)}
          currentPayable={cartData.bill.totalAmount}
          restaurantId={cartData.cart.restaurantId || undefined}
          referenceItemIds={cartData.cart.items.map((i) => i.foodItemId)}
        />
      )}
    </div>
  );
};
