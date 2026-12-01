import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { api, getApiErrorMessage } from '../services/api';
import { CartPayload, CustomizationOption, DailyBudgetSummary, McpStatus } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface BudgetContextValue {
  budget: DailyBudgetSummary | null;
  cartData: CartPayload | null;
  mcpStatus: McpStatus | null;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  refreshBudget: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (
    foodItemId: string,
    quantity?: number,
    customizations?: CustomizationOption[],
    replaceRestaurant?: boolean
  ) => Promise<boolean>;
  updateCartItemQty: (cartItemId: string, quantity: number) => Promise<void>;
  removeCartItem: (cartItemId: string) => Promise<void>;
  applyCoupon: (code: string | null) => Promise<void>;
  clearCart: () => Promise<void>;
}

const BudgetContext = createContext<BudgetContextValue>({
  budget: null,
  cartData: null,
  mcpStatus: null,
  isCartOpen: false,
  setIsCartOpen: () => {},
  refreshBudget: async () => {},
  refreshCart: async () => {},
  addToCart: async () => false,
  updateCartItemQty: async () => {},
  removeCartItem: async () => {},
  applyCoupon: async () => {},
  clearCart: async () => {},
});

export const BudgetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [budget, setBudget] = useState<DailyBudgetSummary | null>(null);
  const [cartData, setCartData] = useState<CartPayload | null>(null);
  const [mcpStatus, setMcpStatus] = useState<McpStatus | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [pendingReplace, setPendingReplace] = useState<{
    foodItemId: string;
    quantity: number;
    customizations: CustomizationOption[];
    newRestaurantName: string;
  } | null>(null);

  const refreshBudget = useCallback(async () => {
    if (!user) {
      setBudget(null);
      return;
    }
    try {
      const res = await api.get<{ budget: DailyBudgetSummary }>('/budget');
      setBudget(res.data.budget);
    } catch {
      // ignore transient
    }
  }, [user]);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCartData(null);
      return;
    }
    try {
      const res = await api.get<CartPayload>('/cart');
      setCartData(res.data);
    } catch {
      // ignore transient
    }
  }, [user]);

  useEffect(() => {
    api
      .get<{ swiggyMcp: McpStatus }>('/integrations/swiggy-mcp')
      .then((res) => setMcpStatus(res.data.swiggyMcp))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      refreshBudget();
      refreshCart();
    } else {
      setBudget(null);
      setCartData(null);
    }
  }, [user, refreshBudget, refreshCart]);

  const addToCart = async (
    foodItemId: string,
    quantity = 1,
    customizations: CustomizationOption[] = [],
    replaceRestaurant = false
  ): Promise<boolean> => {
    if (!user) {
      showToast('Please sign in first to add food to your cart.', 'warning');
      return false;
    }
    try {
      const res = await api.post<CartPayload>('/cart/items', {
        foodItemId,
        quantity,
        customizations,
        replaceRestaurant,
      });
      setCartData(res.data);
      if (res.data.budgetCheck.exceedsRemainingBudget) {
        showToast(
          `Added to cart! Heads up: payable ₹${res.data.bill.totalAmount} exceeds your remaining ₹${Math.max(0, res.data.budgetCheck.remainingToday)} daily budget.`,
          'warning'
        );
      } else {
        showToast('Added to cart!', 'success');
      }
      return true;
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 409 &&
        err.response?.data?.code === 'DIFFERENT_RESTAURANT'
      ) {
        setPendingReplace({
          foodItemId,
          quantity,
          customizations,
          newRestaurantName: err.response.data.newRestaurantName || 'this restaurant',
        });
        return false;
      }
      showToast(getApiErrorMessage(err, 'Could not add item to cart'), 'error');
      return false;
    }
  };

  const updateCartItemQty = async (cartItemId: string, quantity: number) => {
    try {
      const res = await api.put<CartPayload>(`/cart/items/${cartItemId}`, { quantity });
      setCartData(res.data);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const removeCartItem = async (cartItemId: string) => {
    try {
      const res = await api.delete<CartPayload>(`/cart/items/${cartItemId}`);
      setCartData(res.data);
      showToast('Item removed from cart.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const applyCoupon = async (code: string | null) => {
    try {
      const res = await api.post<CartPayload>('/cart/coupon', { code });
      setCartData(res.data);
      if (code) {
        showToast(res.data.bill.couponMessage || `Coupon ${code} applied!`, 'success');
      } else {
        showToast('Coupon removed.', 'info');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not apply coupon'), 'error');
    }
  };

  const clearCart = async () => {
    try {
      const res = await api.delete<CartPayload>('/cart');
      setCartData(res.data);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <BudgetContext.Provider
      value={{
        budget,
        cartData,
        mcpStatus,
        isCartOpen,
        setIsCartOpen,
        refreshBudget,
        refreshCart,
        addToCart,
        updateCartItemQty,
        removeCartItem,
        applyCoupon,
        clearCart,
      }}
    >
      {children}

      {pendingReplace && (
        <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-card border border-orange-100">
            <h3 className="text-lg font-bold text-[#172337]">Replace items in cart?</h3>
            <p className="text-sm text-slate-600 mt-2">
              Your cart currently contains items from{' '}
              <span className="font-semibold text-[#172337]">
                {cartData?.cart.restaurant?.name || 'another restaurant'}
              </span>
              . Do you want to clear the cart and add from{' '}
              <span className="font-semibold text-[#FC8019]">{pendingReplace.newRestaurantName}</span>?
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setPendingReplace(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 font-semibold text-sm text-slate-700 hover:bg-slate-50"
              >
                Keep Current Cart
              </button>
              <button
                onClick={async () => {
                  const p = pendingReplace;
                  setPendingReplace(null);
                  await addToCart(p.foodItemId, p.quantity, p.customizations, true);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#FC8019] text-white font-semibold text-sm hover:bg-[#E36B09]"
              >
                Yes, Start Fresh
              </button>
            </div>
          </div>
        </div>
      )}
    </BudgetContext.Provider>
  );
};

export const useBudget = () => useContext(BudgetContext);
