import React, { useEffect, useState } from 'react';
import { X, LifeBuoy, ArrowRight, Sparkles, Tag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useBudget } from '../context/BudgetContext';
import { Coupon } from '../types';
import { ExclusiveBadge, VegDot } from './ExclusiveBadge';

interface RescueItem {
  foodItemId: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  restaurantId: string;
  restaurantName: string;
  rating: number;
  deliveryTimeMins: number;
  menuPrice: number;
  actualPayable: number;
  payableWithCoupon: number;
  bestCouponCode: string | null;
  savingsVsCurrent: number;
  fitsBudget: boolean;
}

interface RescueResponse {
  targetBudget: number;
  currentPayable: number;
  excessAmount: number;
  exceedsBudget: boolean;
  warningMessage: string;
  sameRestaurantCheaper: RescueItem[];
  otherRestaurantsWithinBudget: RescueItem[];
  smallerCombos: RescueItem[];
  availableCoupons: Coupon[];
  groupSplitTip: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  targetBudget: number;
  currentPayable: number;
  restaurantId?: string;
  referenceItemIds?: string[];
}

export const BudgetRescueModal: React.FC<Props> = ({
  isOpen,
  onClose,
  targetBudget,
  currentPayable,
  restaurantId,
  referenceItemIds = [],
}) => {
  const { addToCart, applyCoupon } = useBudget();
  const [loading, setLoading] = useState(true);
  const [rescue, setRescue] = useState<RescueResponse | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    api
      .post<{ rescue: RescueResponse }>('/ai/budget-rescue', {
        targetBudget,
        currentPayable,
        restaurantId,
        referenceItemIds,
      })
      .then((res) => setRescue(res.data.rescue))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isOpen, targetBudget, currentPayable, restaurantId, referenceItemIds]);

  if (!isOpen) return null;

  const renderItemRow = (item: RescueItem) => (
    <div
      key={item.foodItemId}
      className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:border-[#FC8019] transition"
    >
      <img src={item.imageUrl} alt={item.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <VegDot isVeg={item.isVeg} />
          <div className="font-bold text-sm text-[#172337] truncate">{item.name}</div>
        </div>
        <div className="text-xs text-slate-500 truncate">
          {item.restaurantName} • {item.deliveryTimeMins} mins • {item.rating}★
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Menu ₹{item.menuPrice}</span>
          <span className="font-bold text-[#16A34A]">
            Actual Payable ₹{item.actualPayable}
          </span>
          {item.savingsVsCurrent > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
              Saves ₹{item.savingsVsCurrent}
            </span>
          )}
        </div>
      </div>
      <button
        onClick={async () => {
          const ok = await addToCart(item.foodItemId, 1, [], true);
          if (ok) onClose();
        }}
        className="px-3 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold shrink-0"
      >
        Switch
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFF9F3] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-orange-200 overflow-hidden">
        <div className="p-5 bg-[#172337] text-white flex items-center justify-between">
          <div>
            <ExclusiveBadge label="Smart Budget Rescue" className="mb-1.5" />
            <h3 className="font-display font-bold text-xl flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-[#FC8019]" />
              Meals Within Your ₹{targetBudget} Budget
            </h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Scanning restaurants and actual payable fees...
            </div>
          ) : rescue ? (
            <>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-sm font-medium">
                {rescue.warningMessage} Here are verified alternatives comparing{' '}
                <span className="font-bold">actual final payable amounts</span>:
              </div>

              {rescue.sameRestaurantCheaper.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Cheaper Dishes at Same Restaurant
                  </h4>
                  <div className="space-y-2">{rescue.sameRestaurantCheaper.map(renderItemRow)}</div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Affordable Options Across Campus (Fits ₹{rescue.targetBudget} Payable)
                </h4>
                {rescue.otherRestaurantsWithinBudget.length > 0 ? (
                  <div className="space-y-2">
                    {rescue.otherRestaurantsWithinBudget.map(renderItemRow)}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600">
                    No standalone delivered item fits under ₹{rescue.targetBudget} after delivery & platform fees. Try applying a coupon or splitting a Group Meal below!
                  </div>
                )}
              </div>

              {rescue.smallerCombos.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Light Bites & Smaller Meal Combos
                  </h4>
                  <div className="space-y-2">{rescue.smallerCombos.map(renderItemRow)}</div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#FC8019]" />
                  Available Student Coupons
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {rescue.availableCoupons.map((c) => (
                    <div
                      key={c.code}
                      className="p-3 rounded-xl bg-white border border-orange-100 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-xs text-[#172337]">{c.code}</div>
                        <div className="text-[11px] text-slate-500">{c.description}</div>
                      </div>
                      <button
                        onClick={async () => {
                          await applyCoupon(c.code);
                          onClose();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-orange-50 text-[#FC8019] font-bold text-xs hover:bg-orange-100"
                      >
                        Try
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#172337] to-[#233757] text-white flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-[#FC8019] shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <div className="font-bold">Hostel Group Split Alternative</div>
                    <p className="text-slate-300 mt-0.5">{rescue.groupSplitTip}</p>
                  </div>
                </div>
                <Link
                  to="/groups"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl bg-[#FC8019] text-white font-bold text-xs shrink-0 inline-flex items-center gap-1"
                >
                  Group Mode <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
