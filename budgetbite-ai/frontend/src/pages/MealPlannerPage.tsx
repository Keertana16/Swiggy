import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  ArrowLeftRight,
  ShoppingCart,
  BookmarkCheck,
  X,
  Info,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useBudget } from '../context/BudgetContext';
import { useToast } from '../context/ToastContext';
import { MealPlanData, PlannedMealSlot } from '../types';
import { ExclusiveBadge, VegDot } from '../components/ExclusiveBadge';

interface AltOption {
  foodItemId: string;
  foodName: string;
  imageUrl: string;
  isVeg: boolean;
  calories: number;
  restaurantName: string;
  deliveryTimeMins: number;
  menuPrice: number;
  estimatedPayable: number;
  withinTarget: boolean;
}

export const MealPlannerPage: React.FC = () => {
  const { budget, addToCart } = useBudget();
  const { showToast } = useToast();

  const [dailyBudget, setDailyBudget] = useState(180);
  const [alreadySpent, setAlreadySpent] = useState(0);
  const [foodPreference, setFoodPreference] = useState<'BOTH' | 'VEG' | 'NON_VEG'>('BOTH');
  const [numMeals, setNumMeals] = useState<2 | 3 | 4>(4);
  const [allergiesText, setAllergiesText] = useState('');

  const [plan, setPlan] = useState<MealPlanData | null>(null);
  const [savedPlans, setSavedPlans] = useState<
    Array<{ id: string; title: string; dateStr: string; totalPlanned: number; remainingBudget: number; slots: PlannedMealSlot[] }>
  >([]);
  const [loading, setLoading] = useState(false);

  const [replaceTarget, setReplaceTarget] = useState<PlannedMealSlot | null>(null);
  const [alternatives, setAlternatives] = useState<AltOption[]>([]);
  const [loadingAlts, setLoadingAlts] = useState(false);

  const allergiesList = allergiesText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const generatePlan = async (excludeIds: string[] = []) => {
    setLoading(true);
    try {
      const res = await api.post<{ plan: MealPlanData }>('/meal-planner/generate', {
        dailyBudget,
        alreadySpent,
        foodPreference,
        numMeals,
        allergies: allergiesList,
        excludeIds,
      });
      setPlan(res.data.plan);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to generate plan'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadSaved = () => {
    api
      .get<{ mealPlans: typeof savedPlans }>('/meal-planner/saved')
      .then((res) => setSavedPlans(res.data.mealPlans))
      .catch(() => {});
  };

  useEffect(() => {
    if (budget && alreadySpent === 0) {
      setDailyBudget(Math.max(150, budget.dailyLimit));
    }
    generatePlan();
    loadSaved();
  }, []);

  const openReplaceModal = async (slot: PlannedMealSlot) => {
    setReplaceTarget(slot);
    setLoadingAlts(true);
    try {
      const res = await api.post<{ options: AltOption[] }>('/meal-planner/alternatives', {
        slot: slot.slot,
        maxPrice: slot.menuPrice + Math.max(0, plan?.remainingBudget || 0),
        foodPreference,
        allergies: allergiesList,
        excludeFoodItemId: slot.foodItemId,
      });
      setAlternatives(res.data.options);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoadingAlts(false);
    }
  };

  const applyReplacement = async (newFoodItemId: string) => {
    if (!plan || !replaceTarget) return;
    try {
      const res = await api.post<{ plan: MealPlanData }>('/meal-planner/replace', {
        currentSlots: plan.slots,
        slotToReplace: replaceTarget.slot,
        newFoodItemId,
        dailyBudget: plan.dailyBudget,
        alreadySpent: plan.alreadySpent,
      });
      setPlan(res.data.plan);
      setReplaceTarget(null);
      showToast('Meal replaced and totals recalculated!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleSavePlan = async () => {
    if (!plan) return;
    try {
      await api.post('/meal-planner/save', {
        title: `₹${plan.dailyBudget} ${foodPreference === 'VEG' ? 'Veg ' : ''}Plan (${plan.slots.length} Meals)`,
        dailyBudget: plan.dailyBudget,
        alreadySpent: plan.alreadySpent,
        foodPreference,
        allergies: allergiesList,
        numMeals: plan.slots.length,
        totalPlanned: plan.totalPlanned,
        totalPayableEstimate: plan.totalPayableEstimate,
        remainingBudget: plan.remainingBudget,
        slots: plan.slots,
      });
      showToast('Meal plan saved to your profile!', 'success');
      loadSaved();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <ExclusiveBadge className="mb-1.5" />
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337]">
            Smart Daily Meal Planner
          </h1>
          <p className="text-sm text-slate-600">
            AI plans breakfast, lunch, snack &amp; dinner using real campus menu prices. Swap any meal and totals recalculate live.
          </p>
        </div>
      </div>

      {/* Planner Controls */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-soft border border-orange-100">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Daily Food Budget (₹)
            </label>
            <input
              type="number"
              min={60}
              max={2000}
              value={dailyBudget}
              onChange={(e) => setDailyBudget(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:border-[#FC8019]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Already Spent Today (₹)
            </label>
            <input
              type="number"
              min={0}
              max={2000}
              value={alreadySpent}
              onChange={(e) => setAlreadySpent(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:border-[#FC8019]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Diet Preference
            </label>
            <select
              value={foodPreference}
              onChange={(e) => setFoodPreference(e.target.value as 'BOTH' | 'VEG' | 'NON_VEG')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:border-[#FC8019]"
            >
              <option value="BOTH">Veg &amp; Non-Veg</option>
              <option value="VEG">Vegetarian Only</option>
              <option value="NON_VEG">Non-Veg Preferred</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Meals Needed
            </label>
            <select
              value={numMeals}
              onChange={(e) => setNumMeals(Number(e.target.value) as 2 | 3 | 4)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white focus:outline-none focus:border-[#FC8019]"
            >
              <option value={2}>2 Meals (Lunch + Dinner)</option>
              <option value={3}>3 Meals (B + L + D)</option>
              <option value={4}>4 Meals (+ Evening Snack)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Allergies / Avoid
            </label>
            <input
              type="text"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              placeholder="e.g. Peanuts, Dairy"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FC8019]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={() => generatePlan()}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm transition"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? 'Planning...' : 'Generate Smart Plan'}
          </button>

          {plan && (
            <>
              <button
                onClick={() => generatePlan(plan.slots.map((s) => s.foodItemId))}
                className="px-4 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#172337] font-bold text-xs inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#FC8019]" />
                Regenerate Different Picks
              </button>
              <button
                onClick={handleSavePlan}
                className="px-4 py-2.5 rounded-xl bg-[#172337] hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-[#FC8019]" />
                Save Plan
              </button>
            </>
          )}
        </div>
      </div>

      {/* Plan Summary Banner & Cards */}
      {plan && (
        <>
          <div className="bg-[#172337] text-white rounded-3xl p-5 sm:p-6 shadow-card">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-xs text-slate-300">Available Budget</div>
                <div className="font-display font-bold text-2xl">₹{plan.availableToPlan}</div>
              </div>
              <div>
                <div className="text-xs text-slate-300">Total Planned (Menu)</div>
                <div className="font-display font-bold text-2xl text-[#FC8019]">
                  ₹{plan.totalPlanned}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-300">Remaining Buffer</div>
                <div
                  className={`font-display font-bold text-2xl ${
                    plan.remainingBudget >= 0 ? 'text-[#16A34A]' : 'text-red-400'
                  }`}
                >
                  ₹{plan.remainingBudget}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-300">If Ordered Individually</div>
                <div className="font-display font-bold text-2xl text-amber-300">
                  ₹{plan.totalPayableEstimate}
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-300 flex items-start gap-1.5">
              <Info className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
              <span>{plan.feeNote}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {plan.slots.map((slot) => (
              <div
                key={slot.slot}
                className="bg-white rounded-2xl overflow-hidden shadow-soft border border-orange-100 flex flex-col justify-between"
              >
                <div className="flex gap-4 p-4">
                  <img
                    src={slot.imageUrl}
                    alt={slot.foodName}
                    className="w-24 h-24 rounded-2xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-[#FC8019] text-[10px] font-bold uppercase tracking-wider">
                      {slot.label}
                    </span>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <VegDot isVeg={slot.isVeg} />
                      <h3 className="font-display font-bold text-base text-[#172337] truncate">
                        {slot.foodName}
                      </h3>
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {slot.restaurantName} • {slot.calories} kcal • {slot.deliveryTimeMins} mins
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-xs">
                      <span className="font-bold text-[#172337]">Menu: ₹{slot.menuPrice}</span>
                      <span className="font-semibold text-[#16A34A]">
                        Est. Payable: ₹{slot.estimatedPayable}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{slot.reason}</p>
                  </div>
                </div>

                <div className="px-4 py-3 bg-[#FFF9F3] border-t border-orange-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => openReplaceModal(slot)}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-[#FC8019] text-xs font-bold text-[#172337] inline-flex items-center gap-1.5"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-[#FC8019]" />
                    Replace Meal
                  </button>
                  <button
                    onClick={() => addToCart(slot.foodItemId, 1)}
                    className="px-4 py-1.5 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Saved Plans */}
      {savedPlans.length > 0 && (
        <div className="bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-3">
          <h2 className="font-display font-bold text-lg text-[#172337]">Your Saved Meal Plans</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedPlans.map((sp) => (
              <div
                key={sp.id}
                onClick={() =>
                  setPlan({
                    dailyBudget: sp.totalPlanned + sp.remainingBudget,
                    alreadySpent: 0,
                    availableToPlan: sp.totalPlanned + sp.remainingBudget,
                    totalPlanned: sp.totalPlanned,
                    totalPayableEstimate: sp.slots.reduce((s, x) => s + x.estimatedPayable, 0),
                    remainingBudget: sp.remainingBudget,
                    fitsMenuBudget: sp.remainingBudget >= 0,
                    slots: sp.slots,
                    feeNote: 'Loaded from your saved meal plans.',
                  })
                }
                className="p-4 rounded-2xl bg-[#FFF9F3] border border-orange-100 hover:border-[#FC8019] cursor-pointer transition"
              >
                <div className="font-bold text-sm text-[#172337]">{sp.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{sp.dateStr}</div>
                <div className="mt-2 text-xs font-bold text-[#FC8019]">
                  Menu Total ₹{sp.totalPlanned} • Remaining ₹{sp.remainingBudget}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Replace Meal Modal */}
      {replaceTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 bg-[#172337] text-white flex items-center justify-between">
              <div>
                <div className="text-xs text-[#FC8019] font-bold uppercase">
                  Replace {replaceTarget.label}
                </div>
                <h3 className="font-bold text-lg">Choose an Alternative Dish</h3>
              </div>
              <button onClick={() => setReplaceTarget(null)} className="p-2 rounded-full hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2.5">
              {loadingAlts ? (
                <div className="py-10 text-center text-sm text-slate-500">Loading options...</div>
              ) : (
                alternatives.map((opt) => (
                  <div
                    key={opt.foodItemId}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#FC8019] transition"
                  >
                    <img
                      src={opt.imageUrl}
                      alt={opt.foodName}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <VegDot isVeg={opt.isVeg} />
                        <span className="font-bold text-sm text-[#172337] truncate">
                          {opt.foodName}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {opt.restaurantName} • {opt.deliveryTimeMins} mins
                      </div>
                      <div className="text-xs mt-1">
                        <span className="font-bold text-[#172337]">Menu ₹{opt.menuPrice}</span>
                        <span className="text-slate-400 mx-1.5">•</span>
                        <span className="text-[#16A34A] font-semibold">
                          Payable ₹{opt.estimatedPayable}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => applyReplacement(opt.foodItemId)}
                      className="px-3.5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold shrink-0"
                    >
                      Select
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
