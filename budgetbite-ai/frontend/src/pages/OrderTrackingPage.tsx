import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Package,
  Bike,
  Home,
  ArrowLeft,
  FastForward,
  Info,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { Order } from '../types';
import { useToast } from '../context/ToastContext';

const STAGES = [
  { key: 'ORDER_PLACED', label: 'Order Placed', icon: CheckCircle2 },
  { key: 'RESTAURANT_CONFIRMED', label: 'Restaurant Confirmed', icon: Clock },
  { key: 'PREPARING', label: 'Preparing Food', icon: ChefHat },
  { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup', icon: Package },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Bike },
  { key: 'DELIVERED', label: 'Delivered', icon: Home },
];

export const OrderTrackingPage: React.FC = () => {
  const { id } = useParams();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);

  const loadOrder = () => {
    if (!id) return;
    api
      .get<{ order: Order }>(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  // Auto-advance simulated stage every 7 seconds until delivered for realistic live tracking
  useEffect(() => {
    if (!order || order.status === 'DELIVERED') return;
    const timer = setTimeout(() => {
      api
        .post<{ order: Order }>(`/orders/${order.id}/advance`)
        .then((res) => setOrder(res.data.order))
        .catch(() => {});
    }, 7000);
    return () => clearTimeout(timer);
  }, [order]);

  const handleManualAdvance = async () => {
    if (!order || order.status === 'DELIVERED') return;
    setAdvancing(true);
    try {
      const res = await api.post<{ order: Order }>(`/orders/${order.id}/advance`);
      setOrder(res.data.order);
      showToast(`Order moved to ${res.data.order.status.replace(/_/g, ' ')}`, 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setAdvancing(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center text-sm text-slate-500">
        Loading order tracking...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center">
        <h2 className="font-bold text-lg">Order not found</h2>
        <Link to="/orders" className="text-[#FC8019] text-sm font-bold mt-2 inline-block">
          ← Back to My Orders
        </Link>
      </div>
    );
  }

  const currentIdx = STAGES.findIndex((s) => s.key === order.status);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#FC8019]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Orders
      </Link>

      <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-medium">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            <span className="font-bold">Simulated Delivery Progress:</span> No live delivery partner
            is dispatched in demo mode. Stages advance automatically every 7s or via the demo button.
          </span>
        </div>
        {order.status !== 'DELIVERED' && (
          <button
            onClick={handleManualAdvance}
            disabled={advancing}
            className="px-3 py-1.5 rounded-xl bg-[#172337] text-white font-bold inline-flex items-center gap-1 shrink-0"
          >
            <FastForward className="w-3.5 h-3.5 text-[#FC8019]" />
            Advance Stage (Demo)
          </button>
        )}
      </div>

      {/* Tracker Card */}
      <div className="bg-white rounded-3xl p-6 shadow-card border border-orange-100 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs font-bold text-slate-500">{order.orderNumber}</div>
            <h1 className="font-display font-bold text-2xl text-[#172337]">
              {order.restaurant.name}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Delivering to: {order.addressSnapshot}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Estimated Arrival</div>
            <div className="font-display font-bold text-xl text-[#FC8019]">
              {order.status === 'DELIVERED' ? 'Delivered' : `${order.estimatedMins} mins`}
            </div>
          </div>
        </div>

        {/* 6-Stage Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const completed = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            return (
              <div
                key={stage.key}
                className={`p-3 rounded-2xl border text-center transition ${
                  isCurrent
                    ? 'bg-orange-50 border-[#FC8019] shadow-sm'
                    : completed
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-slate-50 border-slate-100 opacity-60'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-full mx-auto flex items-center justify-center mb-2 ${
                    isCurrent
                      ? 'bg-[#FC8019] text-white'
                      : completed
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-bold text-[#172337] leading-tight">
                  {stage.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Details & Bill */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div className="p-4 rounded-2xl bg-[#FFF9F3] border border-orange-100 space-y-2">
            <div className="font-bold text-sm text-[#172337]">Items Ordered</div>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-xs text-slate-700">
                <span>
                  {item.quantity}x {item.nameSnapshot}
                </span>
                <span className="font-bold">₹{item.lineTotal}</span>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="font-bold text-sm text-[#172337]">Paid Bill Summary</div>
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>₹{order.itemsSubtotal}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery + Platform + Packaging</span>
              <span>₹{order.deliveryFee + order.platformFee + order.packagingFee}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST</span>
              <span>₹{order.taxes}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-[#16A34A] font-semibold">
                <span>Discount ({order.couponCode})</span>
                <span>-₹{order.discount}</span>
              </div>
            )}
            <div className="border-t pt-2 flex justify-between font-bold text-sm text-[#172337]">
              <span>Total Paid ({order.paymentMethod.replace(/_/g, ' ')})</span>
              <span className="text-[#FC8019]">₹{order.totalAmount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
