import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Plus,
  Minus,
  Trash2,
  AlertTriangle,
  Tag,
  ArrowRight,
  LifeBuoy,
  ShoppingBag,
} from 'lucide-react';
import { useBudget } from '../context/BudgetContext';
import { VegDot } from './ExclusiveBadge';
import { BudgetRescueModal } from './BudgetRescueModal';

export const CartDrawer: React.FC = () => {
  const {
    cartData,
    isCartOpen,
    setIsCartOpen,
    updateCartItemQty,
    removeCartItem,
    applyCoupon,
  } = useBudget();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [showRescue, setShowRescue] = useState(false);

  if (!isCartOpen) return null;

  const items = cartData?.cart.items || [];
  const bill = cartData?.bill;
  const budgetCheck = cartData?.budgetCheck;

  return (
    <>
      <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
        <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
          <div className="p-5 border-b border-orange-100 flex items-center justify-between bg-[#FFF9F3]">
            <div>
              <h2 className="font-display font-bold text-lg text-[#172337]">Your Food Cart</h2>
              {cartData?.cart.restaurant && (
                <p className="text-xs text-slate-500">
                  Ordering from <span className="font-semibold text-[#FC8019]">{cartData.cart.restaurant.name}</span>
                </p>
              )}
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 rounded-full hover:bg-orange-100 text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#FC8019] flex items-center justify-center mx-auto mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-[#172337]">Your cart is empty</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Explore budget-friendly meals or ask BudgetBite AI for recommendations.
                </p>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/explore');
                  }}
                  className="mt-5 px-5 py-2.5 rounded-xl bg-[#FC8019] text-white font-semibold text-sm hover:bg-[#E36B09]"
                >
                  Explore Food
                </button>
              </div>
            ) : (
              <>
                {budgetCheck?.exceedsRemainingBudget && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed">
                        <div className="font-bold">Smart Budget Rescue Alert</div>
                        <p className="mt-0.5">{budgetCheck.warningMessage}</p>
                        <button
                          onClick={() => setShowRescue(true)}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#172337] text-white font-semibold text-xs hover:bg-slate-800"
                        >
                          <LifeBuoy className="w-3.5 h-3.5 text-[#FC8019]" />
                          Find meals within my budget
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-white shadow-soft"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <VegDot isVeg={item.isVeg} />
                          <div className="font-semibold text-sm text-[#172337] truncate">{item.name}</div>
                        </div>
                        {item.customizations.length > 0 && (
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {item.customizations.map((c) => c.label).join(', ')}
                          </div>
                        )}
                        <div className="text-xs font-bold text-slate-700 mt-1">
                          ₹{item.lineTotal}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="inline-flex items-center border border-orange-200 rounded-lg bg-orange-50">
                          <button
                            onClick={() => updateCartItemQty(item.id, item.quantity - 1)}
                            className="p-1.5 text-[#FC8019] hover:bg-orange-100 rounded-l-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-bold text-[#172337]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateCartItemQty(item.id, item.quantity + 1)}
                            className="p-1.5 text-[#FC8019] hover:bg-orange-100 rounded-r-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeCartItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500"
                          title="Remove"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coupons */}
                <div className="p-3.5 rounded-2xl bg-[#FFF9F3] border border-orange-100 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#172337]">
                    <Tag className="w-3.5 h-3.5 text-[#FC8019]" />
                    Apply Student Coupon
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="e.g. STUDENT10"
                      className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold uppercase focus:outline-none focus:border-[#FC8019]"
                    />
                    <button
                      onClick={() => {
                        if (couponInput.trim()) applyCoupon(couponInput.trim());
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-[#172337] text-white text-xs font-semibold hover:bg-slate-800"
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
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                          cartData.cart.couponCode === c.code
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#FC8019]'
                        }`}
                      >
                        {c.code}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actual Payable Bill Breakdown */}
                {bill && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="font-bold text-[#172337] text-sm mb-1">
                      Actual Payable Breakdown
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Food Subtotal</span>
                      <span>₹{bill.itemsSubtotal}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Delivery Charge</span>
                      <span>₹{bill.deliveryFee}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Platform & Packaging</span>
                      <span>₹{bill.platformFee + bill.packagingFee}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>GST (5%)</span>
                      <span>₹{bill.taxes}</span>
                    </div>
                    {bill.discount > 0 && (
                      <div className="flex justify-between text-[#16A34A] font-semibold">
                        <span>Coupon ({bill.couponCode})</span>
                        <span>-₹{bill.discount}</span>
                      </div>
                    )}
                    <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-sm text-[#172337]">
                      <span>Final Payable Amount</span>
                      <span className="text-[#FC8019]">₹{bill.totalAmount}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {items.length > 0 && (
            <div className="p-5 border-t border-orange-100 bg-white">
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
              >
                <span>Proceed to Checkout • ₹{bill?.totalAmount}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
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
    </>
  );
};
