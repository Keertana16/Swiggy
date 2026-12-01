import React, { useMemo, useState } from 'react';
import { X, AlertTriangle, CheckCircle2, LifeBuoy } from 'lucide-react';
import { CustomizationGroup, CustomizationOption, FoodItem, Restaurant } from '../types';
import { useBudget } from '../context/BudgetContext';
import { ExclusiveBadge, VegDot } from './ExclusiveBadge';
import { BudgetRescueModal } from './BudgetRescueModal';

interface Props {
  food: FoodItem;
  restaurant: Restaurant;
  onClose: () => void;
}

export const FoodCustomizeModal: React.FC<Props> = ({ food, restaurant, onClose }) => {
  const { budget, addToCart } = useBudget();
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<CustomizationOption[]>([]);
  const [adding, setAdding] = useState(false);
  const [showRescue, setShowRescue] = useState(false);

  const groups: CustomizationGroup[] = useMemo(() => {
    try {
      return JSON.parse(food.customizationsJson || '[]');
    } catch {
      return [];
    }
  }, [food.customizationsJson]);

  const extraPerUnit = selectedOptions.reduce((s, o) => s + o.price, 0);
  const unitPrice = food.basePrice + extraPerUnit;
  const itemsSubtotal = unitPrice * quantity;
  const taxes = Math.round(itemsSubtotal * 0.05);
  const actualPayable =
    itemsSubtotal +
    Math.round(restaurant.deliveryFee) +
    Math.round(restaurant.platformFee) +
    Math.round(restaurant.packagingFee) +
    taxes;

  const remainingBudget = budget ? Math.max(0, budget.remainingToday) : 150;
  const exceeds = budget ? actualPayable > remainingBudget : false;

  const toggleOption = (group: CustomizationGroup, option: CustomizationOption) => {
    if (group.type === 'radio') {
      const otherOptions = selectedOptions.filter(
        (s) => !group.options.some((go) => go.label === s.label)
      );
      setSelectedOptions([...otherOptions, option]);
    } else {
      const exists = selectedOptions.some((s) => s.label === option.label);
      if (exists) {
        setSelectedOptions(selectedOptions.filter((s) => s.label !== option.label));
      } else {
        setSelectedOptions([...selectedOptions, option]);
      }
    }
  };

  const handleAdd = async () => {
    setAdding(true);
    const ok = await addToCart(food.id, quantity, selectedOptions);
    setAdding(false);
    if (ok) onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-orange-100 max-h-[92vh] flex flex-col">
          <div className="relative h-44 shrink-0">
            <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" />
            <button
              onClick={onClose}
              className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-[#172337] hover:bg-white shadow"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-3">
              <ExclusiveBadge label="Actual Payable Intelligence" />
            </div>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <VegDot isVeg={food.isVeg} />
                <h3 className="font-display font-bold text-xl text-[#172337]">{food.name}</h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {restaurant.name} • {food.calories} kcal • {food.prepTimeMins} mins prep
              </p>
              <p className="text-sm text-slate-600 mt-2">{food.description}</p>
            </div>

            {groups.map((group) => (
              <div key={group.title} className="p-3.5 rounded-2xl bg-[#FFF9F3] border border-orange-100">
                <div className="text-xs font-bold text-[#172337] uppercase tracking-wide mb-2">
                  {group.title}
                </div>
                <div className="space-y-2">
                  {group.options.map((opt) => {
                    const checked = selectedOptions.some((s) => s.label === opt.label);
                    return (
                      <label
                        key={opt.label}
                        className="flex items-center justify-between text-sm cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type={group.type === 'radio' ? 'radio' : 'checkbox'}
                            name={group.title}
                            checked={checked}
                            onChange={() => toggleOption(group, opt)}
                            className="accent-[#FC8019] w-4 h-4"
                          />
                          <span className="text-slate-700 font-medium">{opt.label}</span>
                        </div>
                        <span className="text-xs font-semibold text-slate-600">
                          {opt.price > 0 ? `+₹${opt.price}` : 'Included'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Actual Payable Price Breakdown */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-bold text-[#172337] text-sm mb-1">
                <span>Actual Payable Breakdown</span>
                <span className="text-[#FC8019]">₹{actualPayable}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Menu price × {quantity}</span>
                <span>₹{itemsSubtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery + Platform + Packaging</span>
                <span>
                  ₹{Math.round(restaurant.deliveryFee + restaurant.platformFee + restaurant.packagingFee)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST (5%)</span>
                <span>₹{taxes}</span>
              </div>
            </div>

            {budget && (
              <div
                className={`p-3.5 rounded-2xl border text-xs ${
                  exceeds
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {exceeds ? (
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">
                        Exceeds your remaining ₹{remainingBudget} budget by ₹{actualPayable - remainingBudget}
                      </div>
                      <p className="mt-0.5 text-amber-800">
                        Menu price is ₹{itemsSubtotal}, but fees & GST bring total payable to ₹{actualPayable}.
                      </p>
                      <button
                        onClick={() => setShowRescue(true)}
                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#172337] text-white font-semibold"
                      >
                        <LifeBuoy className="w-3.5 h-3.5 text-[#FC8019]" />
                        Open Smart Budget Rescue
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    Fits comfortably inside your ₹{remainingBudget} remaining budget today!
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-4 border-t border-orange-100 bg-white flex items-center justify-between gap-3">
            <div className="inline-flex items-center border border-slate-200 rounded-xl">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 font-bold text-slate-700 hover:bg-slate-50"
              >
                -
              </button>
              <span className="px-3 text-sm font-bold">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3 py-2 font-bold text-[#FC8019] hover:bg-orange-50"
              >
                +
              </button>
            </div>
            <button
              onClick={handleAdd}
              disabled={adding}
              className="flex-1 py-3 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm shadow-md transition disabled:opacity-60"
            >
              {adding ? 'Adding...' : `Add to Cart • ₹${itemsSubtotal} (₹${actualPayable} payable)`}
            </button>
          </div>
        </div>
      </div>

      {showRescue && (
        <BudgetRescueModal
          isOpen={showRescue}
          onClose={() => setShowRescue(false)}
          targetBudget={remainingBudget}
          currentPayable={actualPayable}
          restaurantId={restaurant.id}
          referenceItemIds={[food.id]}
        />
      )}
    </>
  );
};
