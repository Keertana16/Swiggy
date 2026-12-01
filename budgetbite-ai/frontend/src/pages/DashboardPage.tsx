import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Wallet,
  Sparkles,
  Bot,
  Users,
  ArrowRight,
  Star,
  Clock,
  Flame,
  TrendingUp,
  ShoppingBag,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBudget } from '../context/BudgetContext';
import { FoodItem, Order, Restaurant } from '../types';
import { ExclusiveBadge, LoadingCards, VegDot } from '../components/ExclusiveBadge';

interface AiRec {
  foodItemId: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  restaurantId: string;
  restaurantName: string;
  deliveryTimeMins: number;
  rating: number;
  menuPrice: number;
  actualPayable: number;
  fitsRemainingBudget: boolean;
}

const COLLECTIONS = [
  { title: 'Under ₹50 Menu', subtitle: 'Tiffins, samosas & juices', filter: 'maxPrice=50', color: 'from-emerald-600 to-teal-700' },
  { title: 'Hostel Night Bites', subtitle: 'Fast 15–20 min bites', filter: 'maxDelivery=20', color: 'from-[#172337] to-slate-800' },
  { title: 'Student Meal Combos', subtitle: 'Full lunch & dinner', filter: 'maxPrice=100', color: 'from-[#FC8019] to-orange-600' },
  { title: 'Pure Veg Picks', subtitle: 'Fresh vegetarian meals', filter: 'vegOnly=true', color: 'from-green-600 to-emerald-700' },
];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { budget, addToCart } = useBudget();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [budgetFoods, setBudgetFoods] = useState<FoodItem[]>([]);
  const [aiRecs, setAiRecs] = useState<AiRec[]>([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [savedMealPlan, setSavedMealPlan] = useState<{
    title: string;
    totalPlanned: number;
    slots: Array<{ slot: string; foodName: string; menuPrice: number }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ restaurants: Restaurant[] }>('/restaurants'),
      api.get<{ foods: FoodItem[] }>('/foods?maxPrice=65&sortBy=payableLow'),
      api.post<{ recommendations: AiRec[] }>('/ai/recommendations', {}),
      api.get<{ orders: Order[] }>('/orders'),
      api.get<{ mealPlans: Array<{ title: string; totalPlanned: number; slots: Array<{ slot: string; foodName: string; menuPrice: number }> }> }>('/meal-planner/saved'),
    ])
      .then(([restRes, foodRes, aiRes, ordRes, planRes]) => {
        if (!active) return;
        setRestaurants(restRes.data.restaurants.slice(0, 4));
        setBudgetFoods(foodRes.data.foods.slice(0, 4));
        setAiRecs(aiRes.data.recommendations.slice(0, 3));
        setRecentOrders(ordRes.data.orders.slice(0, 3));
        setSavedMealPlan(planRes.data.mealPlans[0] || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const firstName = user?.name.split(' ')[0] || 'Student';

  return (
    <div className="space-y-8">
      {/* Greeting & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337]">
            Hey {firstName}, hungry? 👋
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {user?.profile?.collegeName || 'Campus'} • Deliver to{' '}
            <span className="font-semibold text-[#FC8019]">
              {user?.profile?.defaultLocation || 'Hostel Block B'}
            </span>
          </p>
        </div>

        <form onSubmit={handleSearch} className="relative w-full lg:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search idli, biryani, dosa, ₹50 meals..."
            className="w-full pl-10 pr-24 py-2.5 rounded-2xl bg-white border border-orange-200 text-sm shadow-soft focus:outline-none focus:border-[#FC8019]"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1.5 px-3.5 py-1.5 rounded-xl bg-[#FC8019] text-white text-xs font-bold hover:bg-[#E36B09]"
          >
            Search
          </button>
        </form>
      </div>

      {/* Prominent "Your Budget Today" + Quick AI Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#172337] text-white rounded-3xl p-6 shadow-card relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ExclusiveBadge label="BUDGETBITE EXCLUSIVE • YOUR BUDGET TODAY" />
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                budget?.status === 'EXCEEDED'
                  ? 'bg-red-500/20 text-red-300'
                  : budget?.status === 'WARNING'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {budget?.status === 'EXCEEDED'
                ? 'Budget Exceeded'
                : budget?.status === 'WARNING'
                ? 'Careful Spend'
                : 'On Track'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 mt-5">
            <div>
              <div className="text-xs text-slate-300">Daily Budget</div>
              <div className="font-display font-bold text-2xl sm:text-3xl mt-0.5">
                ₹{budget?.dailyLimit ?? 150}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-300">Spent Today</div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-[#FC8019] mt-0.5">
                ₹{budget?.spentToday ?? 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-300">Remaining</div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-[#16A34A] mt-0.5">
                ₹{Math.max(0, budget?.remainingToday ?? 0)}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  budget?.status === 'EXCEEDED'
                    ? 'bg-red-500'
                    : budget?.status === 'WARNING'
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#16A34A]'
                }`}
                style={{ width: `${Math.min(100, budget?.percentUsedToday ?? 0)}%` }}
              />
            </div>
            <p className="text-xs text-slate-300 mt-2.5">
              {budget?.statusMessage || 'Loading your daily budget summary...'}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/budget"
              className="px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Wallet className="w-4 h-4" />
              Open Budget Manager
            </Link>
            <Link
              to="/insights"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <TrendingUp className="w-4 h-4 text-[#FC8019]" />
              Monthly Forecast
            </Link>
          </div>
        </div>

        {/* Today's Meal Plan Preview + Quick Links */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-soft border border-orange-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <ExclusiveBadge label="Today's Meal Plan" />
              <Link to="/meal-planner" className="text-xs font-bold text-[#FC8019] hover:underline">
                Open Planner →
              </Link>
            </div>

            {savedMealPlan ? (
              <div className="mt-4 space-y-2">
                <div className="font-bold text-sm text-[#172337]">{savedMealPlan.title}</div>
                <div className="grid grid-cols-2 gap-2">
                  {savedMealPlan.slots.slice(0, 4).map((s) => (
                    <div
                      key={s.slot}
                      className="p-2 rounded-xl bg-[#FFF9F3] border border-orange-100 text-xs"
                    >
                      <div className="text-[10px] font-bold uppercase text-slate-400">{s.slot}</div>
                      <div className="font-semibold text-[#172337] truncate">{s.foodName}</div>
                      <div className="text-[#FC8019] font-bold">₹{s.menuPrice}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 mt-4">
                Generate a personalized breakfast, lunch, snack &amp; dinner plan that fits your daily budget.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/assistant"
              className="p-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-xs font-bold text-[#172337] flex items-center gap-2 transition"
            >
              <Bot className="w-4 h-4 text-[#FC8019]" />
              AI Food Assistant
            </Link>
            <Link
              to="/groups"
              className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#172337] flex items-center gap-2 transition"
            >
              <Users className="w-4 h-4 text-[#16A34A]" />
              Hostel Group Order
            </Link>
          </div>
        </div>
      </div>

      {/* Special Student Collections */}
      <div>
        <h2 className="font-display font-bold text-lg text-[#172337] mb-3">
          Student-Focused Collections
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {COLLECTIONS.map((col) => (
            <button
              key={col.title}
              onClick={() => navigate(`/explore?${col.filter}`)}
              className={`text-left p-4 rounded-2xl bg-gradient-to-br ${col.color} text-white shadow-soft hover:scale-[1.01] transition`}
            >
              <div className="font-display font-bold text-base">{col.title}</div>
              <div className="text-xs text-white/80 mt-0.5">{col.subtitle}</div>
            </button>
          ))}
        </div>
      </div>

      {/* AI Recommendations */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FC8019]" />
            <h2 className="font-display font-bold text-xl text-[#172337]">
              AI Picks for Your Remaining ₹{Math.max(0, budget?.remainingToday ?? 90)}
            </h2>
          </div>
          <Link to="/assistant" className="text-xs font-bold text-[#FC8019] hover:underline">
            Ask AI Chat →
          </Link>
        </div>

        {loading ? (
          <LoadingCards count={3} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {aiRecs.map((rec) => (
              <div
                key={rec.foodItemId}
                className="bg-white rounded-2xl p-4 shadow-soft border border-orange-100 flex gap-3.5 items-center"
              >
                <img
                  src={rec.imageUrl}
                  alt={rec.name}
                  className="w-20 h-20 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <VegDot isVeg={rec.isVeg} />
                    <div className="font-bold text-sm text-[#172337] truncate">{rec.name}</div>
                  </div>
                  <div className="text-xs text-slate-500 truncate">{rec.restaurantName}</div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs">
                    <span className="text-slate-500">Menu ₹{rec.menuPrice}</span>
                    <span
                      className={`font-bold ${
                        rec.fitsRemainingBudget ? 'text-[#16A34A]' : 'text-amber-600'
                      }`}
                    >
                      Payable ₹{rec.actualPayable}
                    </span>
                  </div>
                  <button
                    onClick={() => addToCart(rec.foodItemId, 1)}
                    className="mt-2 px-3 py-1 rounded-lg bg-orange-50 hover:bg-[#FC8019] hover:text-white text-[#FC8019] text-xs font-bold transition"
                  >
                    + Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Budget-Friendly Meals */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-xl text-[#172337] flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#FC8019]" />
            Budget-Friendly Campus Meals (Under ₹65)
          </h2>
          <Link to="/explore?maxPrice=65" className="text-xs font-bold text-[#FC8019] hover:underline">
            See All →
          </Link>
        </div>

        {loading ? (
          <LoadingCards count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {budgetFoods.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl overflow-hidden shadow-soft border border-orange-100 flex flex-col justify-between"
              >
                <div className="relative h-36">
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#172337]/90 text-white text-[11px] font-bold">
                    Menu ₹{item.basePrice}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <VegDot isVeg={item.isVeg} />
                      <h3 className="font-bold text-sm text-[#172337] truncate">{item.name}</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {item.restaurant?.name}
                    </p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <div className="text-[11px]">
                      <span className="text-slate-400">Est. Payable: </span>
                      <span className="font-bold text-[#16A34A]">₹{item.actualPayable}</span>
                    </div>
                    <button
                      onClick={() => addToCart(item.id, 1)}
                      className="px-3 py-1.5 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Popular Restaurants */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-xl text-[#172337]">Popular Near Campus</h2>
          <Link to="/explore" className="text-xs font-bold text-[#FC8019] hover:underline inline-flex items-center gap-1">
            Explore All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {restaurants.map((rest) => (
            <Link
              key={rest.id}
              to={`/restaurant/${rest.id}`}
              className="bg-white rounded-2xl overflow-hidden shadow-soft border border-orange-100 hover:shadow-card hover:-translate-y-0.5 transition block"
            >
              <div className="relative h-40">
                <img src={rest.imageUrl} alt={rest.name} className="w-full h-full object-cover" />
                {rest.promoText && (
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#172337]/90 text-white text-[11px] font-bold truncate">
                    {rest.promoText}
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[#172337] truncate">
                    {rest.name}
                  </h3>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold shrink-0">
                    {rest.rating} <Star className="w-3 h-3 fill-current" />
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">{rest.cuisine}</p>
                <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
                    {rest.deliveryTimeMins} mins
                  </span>
                  <span className="font-semibold text-[#172337]">
                    From ₹{rest.minItemPrice}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Orders */}
      {recentOrders.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-xl text-[#172337] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#FC8019]" />
              Recent Orders
            </h2>
            <Link to="/orders" className="text-xs font-bold text-[#FC8019] hover:underline">
              View All Orders →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentOrders.map((ord) => (
              <Link
                key={ord.id}
                to={`/orders/${ord.id}`}
                className="bg-white rounded-2xl p-4 shadow-soft border border-orange-100 hover:border-[#FC8019] transition block"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{ord.orderNumber}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                    {ord.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="font-bold text-sm text-[#172337] mt-1">{ord.restaurant.name}</div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {ord.items.map((i) => `${i.quantity}x ${i.nameSnapshot}`).join(', ')}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-[#FC8019]">Paid ₹{ord.totalAmount}</span>
                  <span className="text-[#172337]">Track / Details →</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
