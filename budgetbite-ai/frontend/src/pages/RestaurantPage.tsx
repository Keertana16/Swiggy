import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Star,
  Clock,
  MapPin,
  Heart,
  Tag,
  ArrowLeft,
  MessageSquarePlus,
  AlertCircle,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Coupon, FoodItem, Restaurant } from '../types';
import { useBudget } from '../context/BudgetContext';
import { useToast } from '../context/ToastContext';
import { ExclusiveBadge, VegDot } from '../components/ExclusiveBadge';
import { FoodCustomizeModal } from '../components/FoodCustomizeModal';

export const RestaurantPage: React.FC = () => {
  const { id } = useParams();
  const { budget, addToCart } = useBudget();
  const { showToast } = useToast();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [vegFilter, setVegFilter] = useState<'ALL' | 'VEG'>('ALL');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [loading, setLoading] = useState(true);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadRestaurant = () => {
    if (!id) return;
    setLoading(true);
    api
      .get<{ restaurant: Restaurant; coupons: Coupon[] }>(`/restaurants/${id}`)
      .then((res) => {
        setRestaurant(res.data.restaurant);
        setCoupons(res.data.coupons);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRestaurant();
  }, [id]);

  const toggleFav = async () => {
    if (!restaurant) return;
    try {
      const res = await api.post<{ isFavourite: boolean }>(
        `/restaurants/${restaurant.id}/favourite`
      );
      setRestaurant({ ...restaurant, isFavourite: res.data.isFavourite });
      showToast(
        res.data.isFavourite ? 'Added to Favourite Restaurants!' : 'Removed from Favourites.',
        'info'
      );
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurant || !reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await api.post(`/restaurants/${restaurant.id}/reviews`, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
      showToast('Review posted!', 'success');
      loadRestaurant();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-8 animate-pulse space-y-4">
        <div className="h-56 bg-orange-100 rounded-2xl" />
        <div className="h-6 bg-slate-200 w-1/3 rounded" />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center">
        <h2 className="font-bold text-lg">Restaurant not found</h2>
        <Link to="/explore" className="text-[#FC8019] font-semibold text-sm mt-2 inline-block">
          ← Back to Explore
        </Link>
      </div>
    );
  }

  const remainingToday = budget ? Math.max(0, budget.remainingToday) : 90;

  return (
    <div className="space-y-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#FC8019]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Explore Food
      </Link>

      {/* Cover Banner */}
      <div className="bg-white rounded-3xl overflow-hidden shadow-card border border-orange-100">
        <div className="relative h-56 sm:h-64">
          <img
            src={restaurant.imageUrl}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#172337]/90 via-[#172337]/30 to-transparent" />
          <button
            onClick={toggleFav}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/95 hover:bg-white shadow-md"
            title="Favourite Restaurant"
          >
            <Heart
              className={`w-5 h-5 ${
                restaurant.isFavourite ? 'text-red-500 fill-red-500' : 'text-slate-700'
              }`}
            />
          </button>

          <div className="absolute bottom-5 left-5 right-5 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                {restaurant.isVegOnly && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-[10px] font-bold">
                    PURE VEG
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                  DEMO RESTAURANT
                </span>
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl">{restaurant.name}</h1>
              <p className="text-xs sm:text-sm text-slate-200 mt-0.5">{restaurant.cuisine}</p>
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white">
                <Star className="w-3.5 h-3.5 fill-current" /> {restaurant.rating}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/15 backdrop-blur">
                <Clock className="w-3.5 h-3.5 text-[#FC8019]" /> {restaurant.deliveryTimeMins} mins
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/15 backdrop-blur">
                <MapPin className="w-3.5 h-3.5 text-[#FC8019]" /> {restaurant.area}
              </span>
            </div>
          </div>
        </div>

        {/* Fee Transparency & Offers Strip */}
        <div className="p-4 sm:p-5 bg-[#FFF9F3] border-t border-orange-100 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-bold text-[#172337]">Fee Transparency: </span>
            Delivery ₹{restaurant.deliveryFee} • Platform ₹{restaurant.platformFee} • Packaging ₹
            {restaurant.packagingFee} + 5% GST
          </div>
          <div className="flex flex-wrap gap-2">
            {coupons.slice(0, 3).map((c) => (
              <span
                key={c.code}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 text-[11px] font-bold text-[#FC8019]"
              >
                <Tag className="w-3 h-3" /> {c.code} ({c.title})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVegFilter('ALL')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
              vegFilter === 'ALL'
                ? 'bg-[#172337] text-white border-[#172337]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            All Dishes
          </button>
          <button
            onClick={() => setVegFilter('VEG')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
              vegFilter === 'VEG'
                ? 'bg-[#16A34A] text-white border-[#16A34A]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            Veg Only
          </button>
        </div>

        {budget && (
          <div className="text-xs font-semibold text-slate-600">
            Remaining Today:{' '}
            <span className="font-bold text-[#16A34A]">₹{remainingToday}</span>
          </div>
        )}
      </div>

      {/* Menu Categories & Items */}
      <div className="space-y-6">
        {restaurant.categories?.map((cat) => {
          const items = cat.foodItems.filter((f) => (vegFilter === 'VEG' ? f.isVeg : true));
          if (items.length === 0) return null;

          return (
            <div key={cat.id} className="space-y-3">
              <h2 className="font-display font-bold text-xl text-[#172337]">
                {cat.name} ({items.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((item) => {
                  const payable = item.actualPayable ?? item.basePrice;
                  const exceedsBudget = budget ? payable > remainingToday : false;

                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl p-4 shadow-soft border border-orange-100 flex gap-4 justify-between"
                    >
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <VegDot isVeg={item.isVeg} />
                            <h3 className="font-bold text-base text-[#172337] truncate">
                              {item.name}
                            </h3>
                          </div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {item.description}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#172337]">
                              ₹{item.basePrice}
                            </span>
                            <ExclusiveBadge
                              label={`Actual Payable ₹${payable}`}
                              className="text-[9px]"
                            />
                          </div>
                          {exceedsBudget && (
                            <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Exceeds ₹{remainingToday} left by ₹{payable - remainingToday}
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            onClick={() => setSelectedFood(item)}
                            className="px-3.5 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FC8019] text-xs font-bold transition"
                          >
                            Customize / Details
                          </button>
                          <button
                            onClick={() => addToCart(item.id, 1)}
                            className="px-4 py-1.5 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold shadow-sm transition"
                          >
                            + Add
                          </button>
                        </div>
                      </div>

                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-28 h-28 rounded-2xl object-cover shrink-0 cursor-pointer"
                        onClick={() => setSelectedFood(item)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Reviews */}
      <div className="bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-5">
        <h2 className="font-display font-bold text-xl text-[#172337]">
          Student Food Reviews ({restaurant.reviews?.length || 0})
        </h2>

        <form onSubmit={handleReviewSubmit} className="p-4 rounded-2xl bg-[#FFF9F3] border border-orange-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#172337] flex items-center gap-1.5">
              <MessageSquarePlus className="w-4 h-4 text-[#FC8019]" />
              Add Your Review
            </span>
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} ★
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share portion size, taste, or budget value..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#FC8019]"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="px-4 py-2 rounded-xl bg-[#172337] text-white text-xs font-bold hover:bg-slate-800"
            >
              Post
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {restaurant.reviews?.map((rev) => (
            <div key={rev.id} className="p-3.5 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#172337]">{rev.user.name}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                  {rev.rating} ★
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5">{rev.comment}</p>
            </div>
          ))}
        </div>
      </div>

      {selectedFood && (
        <FoodCustomizeModal
          food={selectedFood}
          restaurant={restaurant}
          onClose={() => setSelectedFood(null)}
        />
      )}
    </div>
  );
};
