import type { Coupon, FoodItem, Restaurant } from '@prisma/client';

export interface BillLineItem {
  foodItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface BillBreakdown {
  itemsSubtotal: number;
  deliveryFee: number;
  platformFee: number;
  packagingFee: number;
  taxes: number;
  discount: number;
  couponCode: string | null;
  couponMessage: string | null;
  totalAmount: number;
}

/**
 * Deterministic Actual Payable Price calculator.
 * Never invents discounts; only applies valid Coupon rules from DB.
 */
export function calculateBillBreakdown(
  items: Array<{ unitPrice: number; quantity: number }>,
  restaurant: Pick<Restaurant, 'deliveryFee' | 'platformFee' | 'packagingFee'>,
  coupon?: Coupon | null
): BillBreakdown {
  const itemsSubtotal = Math.round(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );

  if (itemsSubtotal === 0) {
    return {
      itemsSubtotal: 0,
      deliveryFee: 0,
      platformFee: 0,
      packagingFee: 0,
      taxes: 0,
      discount: 0,
      couponCode: null,
      couponMessage: null,
      totalAmount: 0,
    };
  }

  let deliveryFee = Math.round(restaurant.deliveryFee);
  const platformFee = Math.round(restaurant.platformFee);
  const packagingFee = Math.round(restaurant.packagingFee);
  const taxes = Math.round(itemsSubtotal * 0.05); // 5% GST

  let discount = 0;
  let couponCode: string | null = null;
  let couponMessage: string | null = null;

  if (coupon && coupon.isActive) {
    if (itemsSubtotal < coupon.minOrderAmount) {
      couponMessage = `Add ₹${Math.ceil(coupon.minOrderAmount - itemsSubtotal)} more to use ${coupon.code}`;
    } else {
      couponCode = coupon.code;
      if (coupon.discountType === 'FREE_DELIVERY') {
        discount = deliveryFee;
        couponMessage = `${coupon.code} applied: Free delivery (-₹${discount})`;
      } else if (coupon.discountType === 'PERCENT') {
        const raw = Math.round((itemsSubtotal * coupon.discountValue) / 100);
        discount = Math.min(raw, coupon.maxDiscount);
        couponMessage = `${coupon.code} applied: ${coupon.discountValue}% off (-₹${discount})`;
      } else {
        discount = Math.min(coupon.discountValue, itemsSubtotal);
        couponMessage = `${coupon.code} applied: Flat ₹${discount} off`;
      }
    }
  }

  const totalAmount = Math.max(
    0,
    itemsSubtotal + deliveryFee + platformFee + packagingFee + taxes - discount
  );

  return {
    itemsSubtotal,
    deliveryFee,
    platformFee,
    packagingFee,
    taxes,
    discount,
    couponCode,
    couponMessage,
    totalAmount,
  };
}

/**
 * Computes the single-item Actual Payable Price for transparent comparison
 * across Explore Food, Meal Planner, Budget Rescue, and AI Assistant.
 */
export function calculateSingleItemPayable(
  item: Pick<FoodItem, 'basePrice'>,
  restaurant: Pick<Restaurant, 'deliveryFee' | 'platformFee' | 'packagingFee'>,
  quantity = 1,
  coupon?: Coupon | null
): BillBreakdown {
  return calculateBillBreakdown(
    [{ unitPrice: item.basePrice, quantity }],
    restaurant,
    coupon
  );
}

/**
 * Helper to check if a food item violates any allergy in the user's profile.
 */
export function violatesAllergy(itemAllergensJson: string, userAllergies: string[]): boolean {
  if (!userAllergies || userAllergies.length === 0) return false;
  let itemAllergens: string[] = [];
  try {
    itemAllergens = JSON.parse(itemAllergensJson || '[]');
  } catch {
    itemAllergens = [];
  }
  const normalizedUser = userAllergies.map((a) => a.trim().toLowerCase()).filter(Boolean);
  return itemAllergens.some((allergen) =>
    normalizedUser.some((u) => allergen.toLowerCase().includes(u) || u.includes(allergen.toLowerCase()))
  );
}

export function inferMealTypeByTime(date = new Date()): 'BREAKFAST' | 'LUNCH' | 'SNACK' | 'DINNER' {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return 'BREAKFAST';
  if (hour >= 11 && hour < 16) return 'LUNCH';
  if (hour >= 16 && hour < 19) return 'SNACK';
  return 'DINNER';
}
