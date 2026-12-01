import React, { useEffect, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Save,
  Coffee,
  Utensils,
  Moon,
  Cookie,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { api, getApiErrorMessage } from '../services/api';
import { useBudget } from '../context/BudgetContext';
import { useToast } from '../context/ToastContext';
import { ExclusiveBadge } from '../components/ExclusiveBadge';

interface ForecastPayload {
  monthly: {
    monthlyLimit: number;
    weeklyLimit: number;
    spentThisMonth: number;
    remainingMonth: number;
    daysRemaining: number;
    avgDailySpend: number;
    recommendedDailyLimit: number;
    estimatedMonthEndSpend: number;
    projectedVariance: number;
    likelyToExceed: boolean;
    forecastMessage: string;
    budgetUtilisationPercent: number;
  };
  charts: {
    weeklyChart: Array<{ day: string; spent: number; budget: number }>;
    monthlyChart: Array<{ date: string; actual: number; projectedBudget: number }>;
  };
  suggestions: string[];
}

interface TransactionItem {
  id: string;
  amount: number;
  mealType: string;
  category: string;
  description: string;
  createdAt: string;
}

export const BudgetManagerPage: React.FC = () => {
  const { budget, refreshBudget } = useBudget();
  const { showToast } = useToast();

  const [limits, setLimits] = useState({
    dailyLimit: 150,
    breakfastLimit: 30,
    lunchLimit: 60,
    dinnerLimit: 40,
    reserveLimit: 20,
    weeklyLimit: 1050,
    monthlyLimit: 4500,
  });

  const [forecast, setForecast] = useState<ForecastPayload | null>(null);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [saving, setSaving] = useState(false);

  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    description: '',
    amount: 35,
    mealType: 'SNACK',
  });

  const loadAll = async () => {
    try {
      const [fcRes, txRes] = await Promise.all([
        api.get<ForecastPayload>('/budget/forecast'),
        api.get<{ transactions: TransactionItem[] }>('/budget/transactions?limit=25'),
      ]);
      setForecast(fcRes.data);
      setTransactions(txRes.data.transactions);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (budget) {
      setLimits({
        dailyLimit: budget.dailyLimit,
        breakfastLimit: budget.breakfastLimit,
        lunchLimit: budget.lunchLimit,
        dinnerLimit: budget.dinnerLimit,
        reserveLimit: budget.reserveLimit,
        weeklyLimit: budget.weeklyLimit,
        monthlyLimit: budget.monthlyLimit,
      });
    }
    loadAll();
  }, [budget]);

  const handleSaveLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/budget', limits);
      await refreshBudget();
      await loadAll();
      showToast('Budget limits updated!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleManualLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.description.trim()) return;
    try {
      await api.post('/budget/transactions', manualForm);
      setManualForm({ description: '', amount: 35, mealType: 'SNACK' });
      setManualOpen(false);
      await refreshBudget();
      await loadAll();
      showToast('Expense logged to today’s budget!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const mealCards = [
    { key: 'BREAKFAST' as const, label: 'Breakfast', icon: Coffee },
    { key: 'LUNCH' as const, label: 'Lunch', icon: Utensils },
    { key: 'SNACK' as const, label: 'Snacks / Reserve', icon: Cookie },
    { key: 'DINNER' as const, label: 'Dinner', icon: Moon },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <ExclusiveBadge label="BUDGETBITE EXCLUSIVE • DAILY & MONTHLY INTELLIGENCE" className="mb-1.5" />
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337]">
            AI Food Budget Manager
          </h1>
          <p className="text-sm text-slate-600">
            Updates automatically only when simulated orders are confirmed—abandoned carts never count.
          </p>
        </div>

        <button
          onClick={() => setManualOpen(!manualOpen)}
          className="px-4 py-2.5 rounded-xl bg-[#172337] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4 text-[#FC8019]" />
          Log Canteen / Offline Meal
        </button>
      </div>

      {manualOpen && (
        <form
          onSubmit={handleManualLog}
          className="bg-white rounded-2xl p-4 shadow-soft border border-orange-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <input
              type="text"
              required
              value={manualForm.description}
              onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
              placeholder="e.g. Campus Canteen Tea & Bun"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₹)</label>
            <input
              type="number"
              min={1}
              required
              value={manualForm.amount}
              onChange={(e) => setManualForm({ ...manualForm, amount: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={manualForm.mealType}
              onChange={(e) => setManualForm({ ...manualForm, mealType: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            >
              <option value="BREAKFAST">Breakfast</option>
              <option value="LUNCH">Lunch</option>
              <option value="SNACK">Snack</option>
              <option value="DINNER">Dinner</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-bold"
            >
              Add
            </button>
          </div>
        </form>
      )}

      {/* Daily Summary + Meal-Wise Breakdown */}
      {budget && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-[#172337] text-white rounded-3xl p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Today’s Daily Budget
              </span>
              <Wallet className="w-5 h-5 text-[#FC8019]" />
            </div>
            <div className="flex items-baseline gap-3">
              <span className="font-display font-extrabold text-4xl">
                ₹{budget.spentToday}
              </span>
              <span className="text-sm text-slate-300">/ ₹{budget.dailyLimit}</span>
            </div>
            <div className="h-3 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  budget.status === 'EXCEEDED'
                    ? 'bg-red-500'
                    : budget.status === 'WARNING'
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#16A34A]'
                }`}
                style={{ width: `${Math.min(100, budget.percentUsedToday)}%` }}
              />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{budget.statusMessage}</p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {mealCards.map((mc) => {
              const Icon = mc.icon;
              const data = budget.mealWiseToday[mc.key];
              const pct = data.limit > 0 ? Math.min(100, Math.round((data.spent / data.limit) * 100)) : 0;
              return (
                <div
                  key={mc.key}
                  className="bg-white rounded-2xl p-4 shadow-soft border border-orange-100 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">{mc.label}</span>
                    <Icon className="w-4 h-4 text-[#FC8019]" />
                  </div>
                  <div className="mt-3">
                    <div className="font-display font-bold text-xl text-[#172337]">
                      ₹{data.spent}
                    </div>
                    <div className="text-[11px] text-slate-400">Limit ₹{data.limit}</div>
                  </div>
                  <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        data.spent > data.limit ? 'bg-red-500' : 'bg-[#FC8019]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Monthly Forecast (Feature 6) */}
      {forecast && (
        <div className="bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <ExclusiveBadge label="Monthly Food Budget Forecast" className="mb-1" />
              <h2 className="font-display font-bold text-xl text-[#172337] flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#FC8019]" />
                Monthly Spend &amp; Month-End Projection
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-500">
              {forecast.monthly.daysRemaining} days remaining this month
            </span>
          </div>

          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 text-sm font-medium ${
              forecast.monthly.likelyToExceed
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {forecast.monthly.likelyToExceed ? (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold">{forecast.monthly.forecastMessage}</div>
              <div className="text-xs mt-1 opacity-90">{forecast.suggestions[0]}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="p-3.5 rounded-2xl bg-[#FFF9F3] border border-orange-100">
              <div className="text-[11px] text-slate-500">Monthly Budget</div>
              <div className="font-display font-bold text-lg text-[#172337]">
                ₹{forecast.monthly.monthlyLimit}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FFF9F3] border border-orange-100">
              <div className="text-[11px] text-slate-500">Spent This Month</div>
              <div className="font-display font-bold text-lg text-[#FC8019]">
                ₹{forecast.monthly.spentThisMonth}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FFF9F3] border border-orange-100">
              <div className="text-[11px] text-slate-500">Remaining</div>
              <div className="font-display font-bold text-lg text-[#16A34A]">
                ₹{forecast.monthly.remainingMonth}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FFF9F3] border border-orange-100">
              <div className="text-[11px] text-slate-500">Avg Daily Spend</div>
              <div className="font-display font-bold text-lg text-[#172337]">
                ₹{forecast.monthly.avgDailySpend}/day
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FFF9F3] border border-orange-100">
              <div className="text-[11px] text-slate-500">Recommended Limit</div>
              <div className="font-display font-bold text-lg text-[#172337]">
                ₹{forecast.monthly.recommendedDailyLimit}/day
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
            <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
              <h3 className="text-sm font-bold text-[#172337] mb-3">
                Last 7 Days Spending vs Daily Limit
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={forecast.charts.weeklyChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="spent" name="Spent (₹)" fill="#FC8019" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="budget" name="Daily Limit (₹)" fill="#172337" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
              <h3 className="text-sm font-bold text-[#172337] mb-3">
                Cumulative Monthly Spend vs Ideal Pace
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecast.charts.monthlyChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="actual"
                      name="Actual Spend (₹)"
                      stroke="#FC8019"
                      fill="#FED7AA"
                    />
                    <Area
                      type="monotone"
                      dataKey="projectedBudget"
                      name="Ideal Budget Pace (₹)"
                      stroke="#16A34A"
                      fill="#BBF7D0"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Editable Budget Limits + Transaction History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveLimits}
          className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-[#172337]">
            Edit Budget Limits
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              { key: 'dailyLimit', label: 'Daily Limit (₹)' },
              { key: 'monthlyLimit', label: 'Monthly Limit (₹)' },
              { key: 'weeklyLimit', label: 'Weekly Limit (₹)' },
              { key: 'breakfastLimit', label: 'Breakfast Target (₹)' },
              { key: 'lunchLimit', label: 'Lunch Target (₹)' },
              { key: 'dinnerLimit', label: 'Dinner Target (₹)' },
              { key: 'reserveLimit', label: 'Snack / Reserve (₹)' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block font-semibold text-slate-600 mb-1">{field.label}</label>
                <input
                  type="number"
                  min={0}
                  value={limits[field.key as keyof typeof limits]}
                  onChange={(e) =>
                    setLimits({ ...limits, [field.key]: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold text-sm focus:outline-none focus:border-[#FC8019]"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Budget Settings'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#172337]">
            Recorded Spending History
          </h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#FFF9F3] border border-orange-100"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#172337] truncate">{tx.description}</div>
                  <div className="text-[11px] text-slate-500">
                    {tx.mealType} • {tx.category} •{' '}
                    {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </div>
                </div>
                <span className="font-bold text-sm text-[#FC8019] shrink-0 ml-3">
                  -₹{tx.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
