export interface StudentProfile {
  id: string;
  collegeName: string;
  hostelOrArea: string;
  foodPreference: 'VEG' | 'NON_VEG' | 'BOTH';
  allergies: string;
  defaultLocation: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  isDemo: boolean;
  profile: StudentProfile | null;
}

export interface DailyBudgetSummary {
  dailyLimit: number;
  breakfastLimit: number;
  lunchLimit: number;
  dinnerLimit: number;
  reserveLimit: number;
  weeklyLimit: number;
  monthlyLimit: number;
  spentToday: number;
  remainingToday: number;
  percentUsedToday: number;
  status: 'HEALTHY' | 'WARNING' | 'EXCEEDED';
  statusMessage: string;
  mealWiseToday: {
    BREAKFAST: { spent: number; limit: number };
    LUNCH: { spent: number; limit: number };
    SNACK: { spent: number; limit: number };
    DINNER: { spent: number; limit: number };
  };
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

export interface CustomizationOption {
  label: string;
  price: number;
}

export interface CustomizationGroup {
  title: string;
  type: 'radio' | 'checkbox';
  options: CustomizationOption[];
}

export interface FoodItem {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  imageUrl: string;
  basePrice: number;
  isVeg: boolean;
  mealSlot: string;
  cuisineTag: string;
  allergens: string;
  calories: number;
  prepTimeMins: number;
  rating: number;
  isPopular: boolean;
  customizationsJson: string;
  actualPayable?: number;
  billBreakdown?: BillBreakdown;
  restaurant?: Restaurant;
}

export interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
  foodItems: FoodItem[];
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { name: string };
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  cuisine: string;
  description: string;
  imageUrl: string;
  rating: number;
  deliveryTimeMins: number;
  deliveryFee: number;
  platformFee: number;
  packagingFee: number;
  isVegOnly: boolean;
  area: string;
  minOrder: number;
  promoText: string | null;
  isFeatured: boolean;
  minItemPrice?: number;
  maxItemPrice?: number;
  minPayablePrice?: number;
  isFavourite?: boolean;
  reviewCount?: number;
  foodItems?: FoodItem[];
  categories?: MenuCategory[];
  reviews?: Review[];
}

export interface CartItem {
  id: string;
  foodItemId: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customizations: CustomizationOption[];
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'FLAT' | 'PERCENT' | 'FREE_DELIVERY';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  isStudentSpecial: boolean;
}

export interface CartPayload {
  cart: {
    id: string;
    restaurantId: string | null;
    restaurant: Restaurant | null;
    couponCode: string | null;
    items: CartItem[];
  };
  bill: BillBreakdown;
  availableCoupons: Coupon[];
  budgetCheck: {
    dailyLimit: number;
    spentToday: number;
    remainingToday: number;
    exceedsRemainingBudget: boolean;
    excessAmount: number;
    warningMessage: string | null;
  };
}

export interface OrderItem {
  id: string;
  foodItemId: string;
  nameSnapshot: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  restaurantId: string;
  restaurant: Restaurant;
  addressSnapshot: string;
  status: string;
  mealType: string;
  itemsSubtotal: number;
  deliveryFee: number;
  platformFee: number;
  packagingFee: number;
  taxes: number;
  discount: number;
  totalAmount: number;
  couponCode: string | null;
  paymentMethod: string;
  paymentStatus: string;
  isSimulated: boolean;
  estimatedMins: number;
  createdAt: string;
  items: OrderItem[];
}

export interface PlannedMealSlot {
  slot: 'BREAKFAST' | 'LUNCH' | 'SNACK' | 'DINNER';
  label: string;
  foodItemId: string;
  foodName: string;
  imageUrl: string;
  isVeg: boolean;
  calories: number;
  restaurantId: string;
  restaurantName: string;
  deliveryTimeMins: number;
  menuPrice: number;
  estimatedFees: number;
  estimatedPayable: number;
  reason: string;
}

export interface MealPlanData {
  dailyBudget: number;
  alreadySpent: number;
  availableToPlan: number;
  totalPlanned: number;
  totalPayableEstimate: number;
  remainingBudget: number;
  fitsMenuBudget: boolean;
  slots: PlannedMealSlot[];
  feeNote: string;
}

export interface GroupMemberDetail {
  id: string;
  name: string;
  avatarColor: string;
  individualBudget: number;
  isHost: boolean;
  items: Array<{
    id: string;
    foodItemId: string;
    name: string;
    imageUrl: string;
    isVeg: boolean;
    restaurantName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  foodTotal: number;
  feeShare: number;
  individualPayable: number;
  remainingIndividualBudget: number;
  exceedsIndividual: boolean;
}

export interface GroupDetailPayload {
  group: {
    id: string;
    code: string;
    name: string;
    hostUserId: string;
    restaurantId: string | null;
    restaurant: Restaurant | null;
    totalBudget: number;
    individualLimit: number;
    status: string;
  };
  members: GroupMemberDetail[];
  bill: BillBreakdown;
  sharedFeesTotal: number;
  perActiveMemberFeeShare: number;
  remainingGroupBudget: number;
  exceedsGroupBudget: boolean;
  warningMessage: string | null;
}

export interface McpStatus {
  connected: boolean;
  mode: 'LIVE_SWIGGY_MCP' | 'DEMO_LOCAL_DB';
  endpoint: string;
  authStandard: string;
  statusLabel: string;
  availableTools: string[];
  note: string;
}
