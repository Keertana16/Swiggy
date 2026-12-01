import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  RotateCcw,
  Heart,
  MapPin,
  User as UserIcon,
  RotateCw,
  LogOut,
  ShieldCheck,
  Save,
  Trash2,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBudget } from '../context/BudgetContext';
import { useToast } from '../context/ToastContext';
import { Order, Restaurant } from '../types';

interface Address {
  id: string;
  label: string;
  fullAddress: string;
  area: string;
}

export const OrdersPage: React.FC = () => {
  const { refreshCart } = useBudget();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ orders: Order[] }>('/orders')
      .then((res) => setOrders(res.data.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleReorder = async (orderId: string) => {
    try {
      await api.post(`/orders/${orderId}/reorder`);
      await refreshCart();
      showToast('Items loaded into your cart!', 'success');
      navigate('/checkout');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337] flex items-center gap-2">
          <ShoppingBag className="w-6 h-6 text-[#FC8019]" />
          My Orders
        </h1>
        <p className="text-sm text-slate-600">
          Track live simulated deliveries or reorder your favourite budget meals in one click.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-8 text-center text-sm text-slate-500">
          Loading order history...
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-orange-100">
          <h3 className="font-bold text-[#172337]">No orders placed yet</h3>
          <Link
            to="/explore"
            className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-bold"
          >
            Explore Food
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="bg-white rounded-2xl p-5 shadow-soft border border-orange-100 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">{ord.orderNumber}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                    {ord.status.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="font-display font-bold text-lg text-[#172337]">
                  {ord.restaurant.name}
                </div>
                <div className="text-xs text-slate-600">
                  {ord.items.map((i) => `${i.quantity}x ${i.nameSnapshot}`).join(', ')}
                </div>
                <div className="text-xs text-slate-400">Delivered to: {ord.addressSnapshot}</div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="text-right mr-2">
                  <div className="text-xs text-slate-500">Total Paid</div>
                  <div className="font-display font-bold text-lg text-[#FC8019]">
                    ₹{ord.totalAmount}
                  </div>
                </div>
                <Link
                  to={`/orders/${ord.id}`}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:border-[#FC8019] text-xs font-bold text-[#172337]"
                >
                  Track / Details
                </Link>
                <button
                  onClick={() => handleReorder(ord.id)}
                  className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reorder
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const { mcpStatus, refreshBudget, refreshCart } = useBudget();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [favourites, setFavourites] = useState<Restaurant[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    collegeName: user?.profile?.collegeName || '',
    hostelOrArea: user?.profile?.hostelOrArea || '',
    defaultLocation: user?.profile?.defaultLocation || '',
    foodPreference: (user?.profile?.foodPreference || 'BOTH') as 'VEG' | 'NON_VEG' | 'BOTH',
    allergiesText: '',
  });

  useEffect(() => {
    if (user) {
      let parsedAllergies: string[] = [];
      try {
        parsedAllergies = JSON.parse(user.profile?.allergies || '[]');
      } catch {
        parsedAllergies = [];
      }
      setForm({
        name: user.name,
        phone: user.phone,
        collegeName: user.profile?.collegeName || '',
        hostelOrArea: user.profile?.hostelOrArea || '',
        defaultLocation: user.profile?.defaultLocation || '',
        foodPreference: (user.profile?.foodPreference || 'BOTH') as 'VEG' | 'NON_VEG' | 'BOTH',
        allergiesText: parsedAllergies.join(', '),
      });
    }
    api.get<{ favourites: Restaurant[] }>('/favourites').then((r) => setFavourites(r.data.favourites)).catch(() => {});
    api.get<{ addresses: Address[] }>('/addresses').then((r) => setAddresses(r.data.addresses)).catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const allergies = form.allergiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.put('/auth/profile', {
        name: form.name,
        phone: form.phone,
        collegeName: form.collegeName,
        hostelOrArea: form.hostelOrArea,
        defaultLocation: form.defaultLocation,
        foodPreference: form.foodPreference,
        allergies,
      });
      await refreshUser();
      showToast('Profile & preferences saved!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = async (addrId: string) => {
    await api.delete(`/addresses/${addrId}`);
    setAddresses((prev) => prev.filter((a) => a.id !== addrId));
    showToast('Address deleted.', 'info');
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await api.post('/demo/reset');
      await Promise.all([refreshUser(), refreshBudget(), refreshCart()]);
      showToast('Demo data reset to fresh competition state!', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337] flex items-center gap-2">
            <UserIcon className="w-6 h-6 text-[#FC8019]" />
            Student Profile &amp; Settings
          </h1>
          <p className="text-sm text-slate-600">{user?.email}</p>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={handleResetDemo}
            disabled={resetting}
            className="px-4 py-2 rounded-xl bg-[#172337] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RotateCw className={`w-4 h-4 text-[#FC8019] ${resetting ? 'animate-spin' : ''}`} />
            {resetting ? 'Resetting...' : 'Reset Demo Data'}
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-soft border border-orange-100 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-[#172337]">
            Account &amp; Food Preferences
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">College</label>
              <input
                type="text"
                value={form.collegeName}
                onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Default Location</label>
              <input
                type="text"
                value={form.defaultLocation}
                onChange={(e) => setForm({ ...form, defaultLocation: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Diet Preference</label>
              <select
                value={form.foodPreference}
                onChange={(e) =>
                  setForm({
                    ...form,
                    foodPreference: e.target.value as 'VEG' | 'NON_VEG' | 'BOTH',
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="BOTH">Veg &amp; Non-Veg</option>
                <option value="VEG">Vegetarian Only</option>
                <option value="NON_VEG">Non-Veg Preferred</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                Allergies (comma-separated)
              </label>
              <input
                type="text"
                value={form.allergiesText}
                onChange={(e) => setForm({ ...form, allergiesText: e.target.value })}
                placeholder="e.g. Peanuts, Dairy"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
            <Link
              to="/budget"
              className="px-4 py-2.5 rounded-xl bg-orange-50 text-[#172337] text-xs font-bold"
            >
              Open Budget Settings →
            </Link>
          </div>
        </form>

        {/* Right: Saved Restaurants, Addresses & Swiggy MCP Status */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl p-5 shadow-soft border border-orange-100 space-y-3">
            <h2 className="font-display font-bold text-base text-[#172337] flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-500" />
              Saved Favourite Restaurants
            </h2>
            {favourites.length === 0 ? (
              <p className="text-xs text-slate-500">No favourite restaurants saved yet.</p>
            ) : (
              <div className="space-y-2">
                {favourites.map((fav) => (
                  <Link
                    key={fav.id}
                    to={`/restaurant/${fav.id}`}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FFF9F3] hover:bg-orange-50 transition"
                  >
                    <img
                      src={fav.imageUrl}
                      alt={fav.name}
                      className="w-11 h-11 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-[#172337] truncate">{fav.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{fav.cuisine}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-5 shadow-soft border border-orange-100 space-y-3">
            <h2 className="font-display font-bold text-base text-[#172337] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FC8019]" />
              Saved Campus Addresses
            </h2>
            <div className="space-y-2">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFF9F3] text-xs"
                >
                  <div>
                    <div className="font-bold text-[#172337]">{a.label}</div>
                    <div className="text-slate-500">{a.fullAddress}</div>
                  </div>
                  <button
                    onClick={() => handleDeleteAddress(a.id)}
                    className="text-slate-400 hover:text-red-500 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {mcpStatus && (
            <div className="bg-[#172337] text-white rounded-3xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FC8019]">
                <ShieldCheck className="w-4 h-4" />
                Swiggy Builders Club MCP Adapter
              </div>
              <div className="text-sm font-bold">{mcpStatus.statusLabel}</div>
              <p className="text-xs text-slate-300 leading-relaxed">{mcpStatus.note}</p>
              <div className="text-[11px] text-slate-400 pt-1">
                Endpoint: <code>{mcpStatus.endpoint}</code> ({mcpStatus.authStandard})
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
