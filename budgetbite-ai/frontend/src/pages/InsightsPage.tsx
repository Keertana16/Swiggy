import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Award,
  Heart,
  Sparkles,
  Wallet,
  PiggyBank,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../services/api';
import { ExclusiveBadge } from '../components/ExclusiveBadge';

interface InsightsResponse {
  monthly: {
    spentThisMonth: number;
    monthlyLimit: number;
    budgetUtilisationPercent: number;
    thisWeekSpend: number;
    lastWeekSpend: number;
  };
  charts: {
    weeklyChart: Array<{ day: string; spent: number; budget: number }>;
    vegVsNonVeg: Array<{ name: string; value: number; color: string }>;
    mealWise: Array<{ meal: string; total: number; count: number }>;
  };
  analytics: {
    mostOrderedFood: { name: string; count: number; totalSpent: number } | null;
    favouriteRestaurant: { id: string; name: string; count: number; totalSpent: number } | null;
    avgMealCost: number;
    mostExpensiveMeal: { description: string; amount: number; date: string } | null;
    estimatedSavings: number;
    totalCouponSavings: number;
  };
  insights: string[];
}

export const InsightsPage: React.FC = () => {
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<InsightsResponse>('/budget/forecast')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center text-sm text-slate-500">
        Loading your personal food spending analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <ExclusiveBadge label="BUDGETBITE EXCLUSIVE • FOOD ANALYTICS" className="mb-1.5" />
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337]">
          Budget-Aware Food Insights
        </h1>
        <p className="text-sm text-slate-600">
          Computed strictly from your real recorded BudgetBite orders and transactions.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-soft border border-orange-100">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Average Meal Cost</span>
            <Wallet className="w-4 h-4 text-[#FC8019]" />
          </div>
          <div className="font-display font-bold text-2xl text-[#172337] mt-2">
            ₹{data.analytics.avgMealCost}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {data.monthly.budgetUtilisationPercent}% of monthly budget used
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-soft border border-orange-100">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Estimated Savings</span>
            <PiggyBank className="w-4 h-4 text-[#16A34A]" />
          </div>
          <div className="font-display font-bold text-2xl text-[#16A34A] mt-2">
            ₹{data.analytics.estimatedSavings}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Includes ₹{data.analytics.totalCouponSavings} coupon savings
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-soft border border-orange-100">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Most Ordered Dish</span>
            <Award className="w-4 h-4 text-[#FC8019]" />
          </div>
          <div className="font-display font-bold text-lg text-[#172337] mt-2 truncate">
            {data.analytics.mostOrderedFood?.name || 'No orders yet'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {data.analytics.mostOrderedFood
              ? `Ordered ${data.analytics.mostOrderedFood.count} times`
              : 'Place an order to track'}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-soft border border-orange-100">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Favourite Spot</span>
            <Heart className="w-4 h-4 text-red-500" />
          </div>
          <div className="font-display font-bold text-lg text-[#172337] mt-2 truncate">
            {data.analytics.favouriteRestaurant?.name || 'No orders yet'}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {data.analytics.favouriteRestaurant
              ? `${data.analytics.favouriteRestaurant.count} orders • ₹${Math.round(
                  data.analytics.favouriteRestaurant.totalSpent
                )}`
              : 'Explore restaurants'}
          </div>
        </div>
      </div>

      {/* AI Generated Spending Insights */}
      <div className="bg-[#172337] text-white rounded-3xl p-6 shadow-card space-y-3">
        <div className="flex items-center gap-2 font-display font-bold text-lg">
          <Sparkles className="w-5 h-5 text-[#FC8019]" />
          Personal Spending Insights
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.insights.map((msg, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-2xl bg-white/10 border border-white/10 text-xs sm:text-sm leading-relaxed"
            >
              {msg}
            </div>
          ))}
        </div>
        {data.analytics.mostExpensiveMeal && (
          <div className="text-xs text-slate-300 pt-1">
            Most expensive meal this month:{' '}
            <span className="font-bold text-[#FC8019]">
              {data.analytics.mostExpensiveMeal.description} (₹
              {data.analytics.mostExpensiveMeal.amount})
            </span>
          </div>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-soft border border-orange-100">
          <h3 className="font-display font-bold text-base text-[#172337] mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#FC8019]" />
            Meal-Wise Spending (This Month)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.mealWise}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="meal" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" name="Spent (₹)" fill="#FC8019" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl p-5 shadow-soft border border-orange-100">
          <h3 className="font-display font-bold text-base text-[#172337] mb-3">
            Veg vs Non-Veg Spend Split
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.charts.vegVsNonVeg}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {data.charts.vegVsNonVeg.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs font-semibold">
            {data.charts.vegVsNonVeg.map((v) => (
              <span key={v.name} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: v.color }} />
                {v.name}: ₹{v.value}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-3xl p-5 shadow-soft border border-orange-100 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-[#172337]">
              Week-over-Week
            </h3>
            <div className="mt-4 space-y-3">
              <div className="p-3 rounded-xl bg-[#FFF9F3]">
                <div className="text-xs text-slate-500">This Week</div>
                <div className="font-display font-bold text-xl text-[#FC8019]">
                  ₹{data.monthly.thisWeekSpend}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <div className="text-xs text-slate-500">Last Week</div>
                <div className="font-display font-bold text-xl text-[#172337]">
                  ₹{data.monthly.lastWeekSpend}
                </div>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-4">
            Tip: Using Student Coupons and Hostel Group splitting lowers average meal cost by ~18%.
          </p>
        </div>
      </div>
    </div>
  );
};
