import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Star, Clock, SlidersHorizontal, Heart, Utensils } from 'lucide-react';
import { api } from '../services/api';
import { FoodItem, Restaurant } from '../types';
import { useBudget } from '../context/BudgetContext';
import { ExclusiveBadge, LoadingCards, VegDot } from '../components/ExclusiveBadge';

const CATEGORIES = [
  'All',
  'Biryani',
  'South Indian',
  'North Indian',
  'Pizza',
  'Burgers',
  'Chinese',
  'Snacks',
  'Healthy Food',
  'Beverages',
  'Desserts',
];

export const ExplorePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { addToCart, mcpStatus } = useBudget();

  const [viewTab, setViewTab] = useState<'restaurants' | 'dishes'>('restaurants');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number | null>(
    searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : null
  );
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>(
    searchParams.get('vegOnly') === 'true' ? 'VEG' : 'ALL'
  );
  const [minRating, setMinRating] = useState<number | null>(null);
  const [maxDelivery, setMaxDelivery] = useState<number | null>(
    searchParams.get('maxDelivery') ? Number(searchParams.get('maxDelivery')) : null
  );
  const [sortBy, setSortBy] = useState('featured');

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category !== 'All') params.set('category', category);
    if (dietFilter === 'VEG') params.set('vegOnly', 'true');
    if (dietFilter === 'NON_VEG') params.set('nonVegOnly', 'true');
    if (maxPrice !== null) params.set('maxPrice', String(maxPrice));
    if (minRating !== null) params.set('minRating', String(minRating));
    if (maxDelivery !== null) params.set('maxDeliveryTime', String(maxDelivery));
    params.set('sortBy', sortBy);

    Promise.all([
      api.get<{ restaurants: Restaurant[] }>(`/restaurants?${params.toString()}`),
      api.get<{ foods: FoodItem[] }>(`/foods?${params.toString()}`),
    ])
      .then(([restRes, foodRes]) => {
        setRestaurants(restRes.data.restaurants);
        setFoods(foodRes.data.foods);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, category, dietFilter, maxPrice, minRating, maxDelivery, sortBy]);

  const toggleFav = async (e: React.MouseEvent, restId: string) => {
    e.preventDefault();
    try {
      const res = await api.post<{ isFavourite: boolean }>(`/restaurants/${restId}/favourite`);
      setRestaurants((prev) =>
        prev.map((r) => (r.id === restId ? { ...r, isFavourite: res.data.isFavourite } : r))
      );
    } catch {
      // ignore if unauthenticated
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337]">
              Explore Campus Food
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
              {mcpStatus?.connected ? 'Live Swiggy MCP' : 'Demo Data'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Budget filters use item menu prices; actual checkout payable cost (with fees &amp; GST) is shown transparently on every dish.
          </p>
        </div>

        <div className="inline-flex p-1 bg-white rounded-xl border border-orange-200 shadow-soft self-start">
          <button
            onClick={() => setViewTab('restaurants')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              viewTab === 'restaurants' ? 'bg-[#FC8019] text-white' : 'text-slate-600'
            }`}
          >
            Restaurants ({restaurants.length})
          </button>
          <button
            onClick={() => setViewTab('dishes')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              viewTab === 'dishes' ? 'bg-[#FC8019] text-white' : 'text-slate-600'
            }`}
          >
            Dishes &amp; Payable Cost ({foods.length})
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-2xl p-4 shadow-soft border border-orange-100 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurants, dosa, biryani, sandwich, wraps..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FC8019]"
            />
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#172337] bg-white focus:outline-none focus:border-[#FC8019]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="priceLow">Sort: Menu Price (Low → High)</option>
              {viewTab === 'dishes' && (
                <option value="payableLow">Sort: Actual Payable (Low → High)</option>
              )}
              <option value="rating">Sort: Highest Rated</option>
              <option value="deliveryTime">Sort: Fastest Delivery</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                category === cat
                  ? 'bg-[#172337] text-white border-[#172337]'
                  : 'bg-[#FFF9F3] text-slate-700 border-orange-100 hover:border-[#FC8019]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Budget, Diet, Rating & Delivery Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
          </span>

          {[50, 100, 150].map((amt) => (
            <button
              key={amt}
              onClick={() => setMaxPrice(maxPrice === amt ? null : amt)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                maxPrice === amt
                  ? 'bg-[#FC8019] text-white border-[#FC8019]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#FC8019]'
              }`}
            >
              Under ₹{amt}
            </button>
          ))}

          <button
            onClick={() => setDietFilter(dietFilter === 'VEG' ? 'ALL' : 'VEG')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              dietFilter === 'VEG'
                ? 'bg-[#16A34A] text-white border-[#16A34A]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Veg Only
          </button>

          <button
            onClick={() => setDietFilter(dietFilter === 'NON_VEG' ? 'ALL' : 'NON_VEG')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              dietFilter === 'NON_VEG'
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Non-Veg
          </button>

          <button
            onClick={() => setMinRating(minRating === 4.4 ? null : 4.4)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              minRating === 4.4
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Rating 4.4+
          </button>

          <button
            onClick={() => setMaxDelivery(maxDelivery === 20 ? null : 20)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              maxDelivery === 20
                ? 'bg-[#172337] text-white border-[#172337]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Under 20 mins
          </button>

          {(maxPrice || dietFilter !== 'ALL' || minRating || maxDelivery || category !== 'All' || search) && (
            <button
              onClick={() => {
                setSearch('');
                setCategory('All');
                setMaxPrice(null);
                setDietFilter('ALL');
                setMinRating(null);
                setMaxDelivery(null);
              }}
              className="ml-auto text-xs font-bold text-[#FC8019] hover:underline"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingCards count={8} />
      ) : viewTab === 'restaurants' ? (
        restaurants.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-orange-100">
            <Utensils className="w-10 h-10 text-orange-300 mx-auto mb-3" />
            <h3 className="font-bold text-[#172337]">No restaurants matched your filters</h3>
            <p className="text-xs text-slate-500 mt-1">
              Try relaxing the price or delivery time filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {restaurants.map((rest) => (
              <Link
                key={rest.id}
                to={`/restaurant/${rest.id}`}
                className="bg-white rounded-2xl overflow-hidden shadow-soft border border-orange-100 hover:shadow-card hover:-translate-y-0.5 transition flex flex-col"
              >
                <div className="relative h-44">
                  <img src={rest.imageUrl} alt={rest.name} className="w-full h-full object-cover" />
                  <button
                    onClick={(e) => toggleFav(e, rest.id)}
                    title="Save Favourite"
                    className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white shadow"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        rest.isFavourite ? 'text-red-500 fill-red-500' : 'text-slate-600'
                      }`}
                    />
                  </button>
                  {rest.isVegOnly && (
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                      PURE VEG
                    </span>
                  )}
                  {rest.promoText && (
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 px-3 py-1 rounded-lg bg-[#172337]/90 text-white text-xs font-bold truncate">
                      {rest.promoText}
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-lg text-[#172337] truncate">
                        {rest.name}
                      </h3>
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shrink-0">
                        {rest.rating} <Star className="w-3 h-3 fill-current" />
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{rest.cuisine}</p>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{rest.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
                      {rest.deliveryTimeMins} mins • {rest.area}
                    </span>
                    <span className="font-bold text-[#172337]">
                      Items ₹{rest.minItemPrice}–₹{rest.maxItemPrice}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )
      ) : foods.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-orange-100">
          <h3 className="font-bold text-[#172337]">No dishes matched your filters</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {foods.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl overflow-hidden shadow-soft border border-orange-100 flex flex-col justify-between"
            >
              <div className="relative h-40">
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                <div className="absolute top-2.5 left-2.5">
                  <ExclusiveBadge label={`Payable ₹${item.actualPayable}`} />
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <VegDot isVeg={item.isVeg} />
                    <h3 className="font-bold text-base text-[#172337] truncate">{item.name}</h3>
                  </div>
                  <Link
                    to={`/restaurant/${item.restaurantId}`}
                    className="text-xs font-semibold text-[#FC8019] hover:underline"
                  >
                    {item.restaurant?.name} • {item.restaurant?.deliveryTimeMins} mins
                  </Link>
                  <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{item.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <div className="font-bold text-[#172337]">Menu ₹{item.basePrice}</div>
                    <div className="text-[11px] text-slate-500">
                      With fees &amp; GST: <span className="font-bold text-[#16A34A]">₹{item.actualPayable}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => addToCart(item.id, 1)}
                    className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold shadow-sm"
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
