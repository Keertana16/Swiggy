import { prisma } from '../utils/prisma';
import { calculateSingleItemPayable, violatesAllergy } from '../utils/pricing';
import { getDailyBudgetSummary } from '../services/budgetService';

export interface PlannerInput {
  dailyBudget: number;
  foodPreference: 'VEG' | 'NON_VEG' | 'BOTH';
  numMeals: 2 | 3 | 4;
  alreadySpent: number;
  allergies: string[];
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

const SLOT_CONFIGS: Record<
  2 | 3 | 4,
  Array<{ slot: PlannedMealSlot['slot']; label: string; weight: number }>
> = {
  2: [
    { slot: 'LUNCH', label: 'Lunch', weight: 0.55 },
    { slot: 'DINNER', label: 'Dinner', weight: 0.45 },
  ],
  3: [
    { slot: 'BREAKFAST', label: 'Breakfast', weight: 0.22 },
    { slot: 'LUNCH', label: 'Lunch', weight: 0.44 },
    { slot: 'DINNER', label: 'Dinner', weight: 0.34 },
  ],
  4: [
    { slot: 'BREAKFAST', label: 'Breakfast', weight: 0.2 },
    { slot: 'LUNCH', label: 'Lunch', weight: 0.38 },
    { slot: 'SNACK', label: 'Evening Snack', weight: 0.14 },
    { slot: 'DINNER', label: 'Dinner', weight: 0.28 },
  ],
};

export async function generateDailyMealPlan(
  input: PlannerInput,
  excludeIds: string[] = []
) {
  const remainingToPlan = Math.max(0, Math.round(input.dailyBudget - input.alreadySpent));
  const allItems = await prisma.foodItem.findMany({
    include: { restaurant: true },
  });

  // Filter strictly by preference and allergies
  const safeItems = allItems.filter((item) => {
    if (input.foodPreference === 'VEG' && !item.isVeg) return false;
    if (input.foodPreference === 'NON_VEG' && item.isVeg) {
      // Allow veg sides if needed, but prioritize non-veg later
    }
    if (violatesAllergy(item.allergens, input.allergies)) return false;
    return true;
  });

  const slotsDef = SLOT_CONFIGS[input.numMeals] || SLOT_CONFIGS[3];
  const selectedSlots: PlannedMealSlot[] = [];
  const usedItemIds = new Set<string>(excludeIds);

  // Reserve approximate per-meal delivery overhead awareness, while tracking both menu total & actual payable
  let runningMenuTotal = 0;

  for (let i = 0; i < slotsDef.length; i++) {
    const def = slotsDef[i];
    const remainingBudgetForSlots = Math.max(0, remainingToPlan - runningMenuTotal);
    const remainingSlotsCount = slotsDef.length - i;
    const targetForSlot = Math.max(
      25,
      Math.round((remainingToPlan * def.weight) || remainingBudgetForSlots / remainingSlotsCount)
    );

    // Filter candidates matching mealSlot (or ANY), avoiding repetition unless necessary
    let candidates = safeItems.filter(
      (item) =>
        (item.mealSlot === def.slot || item.mealSlot === 'ANY') &&
        !usedItemIds.has(item.id)
    );
    if (candidates.length === 0) {
      candidates = safeItems.filter((item) => !usedItemIds.has(item.id));
    }
    if (candidates.length === 0) {
      candidates = safeItems;
    }

    // Score candidates: stay within slot target, respect NON_VEG preference on main meals, good rating
    const scored = candidates
      .map((item) => {
        const bill = calculateSingleItemPayable(item, item.restaurant, 1);
        const withinSlotMenu = item.basePrice <= targetForSlot;
        const withinRemaining = item.basePrice <= remainingBudgetForSlots + 5;
        let score = 0;

        if (withinSlotMenu) score += 50;
        if (withinRemaining) score += 40;
        if (item.mealSlot === def.slot) score += 30;
        if (input.foodPreference === 'NON_VEG' && !item.isVeg && (def.slot === 'LUNCH' || def.slot === 'DINNER')) {
          score += 25;
        }
        score += item.restaurant.rating * 6;
        // Prefer closer to target without blowing budget
        const priceDiff = Math.abs(targetForSlot - item.basePrice);
        score -= priceDiff * 0.4;
        if (item.basePrice > remainingBudgetForSlots) {
          score -= (item.basePrice - remainingBudgetForSlots) * 3;
        }

        return { item, bill, score };
      })
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    if (best) {
      usedItemIds.add(best.item.id);
      runningMenuTotal += best.item.basePrice;
      const estimatedFees = best.bill.totalAmount - best.item.basePrice;

      selectedSlots.push({
        slot: def.slot,
        label: def.label,
        foodItemId: best.item.id,
        foodName: best.item.name,
        imageUrl: best.item.imageUrl,
        isVeg: best.item.isVeg,
        calories: best.item.calories,
        restaurantId: best.item.restaurantId,
        restaurantName: best.item.restaurant.name,
        deliveryTimeMins: best.item.restaurant.deliveryTimeMins,
        menuPrice: best.item.basePrice,
        estimatedFees,
        estimatedPayable: best.bill.totalAmount,
        reason: `Fits ₹${targetForSlot} ${def.label.toLowerCase()} target • ${best.item.restaurant.rating}★ (${best.item.restaurant.deliveryTimeMins} mins)`,
      });
    }
  }

  const totalMenuPlanned = Math.round(selectedSlots.reduce((s, m) => s + m.menuPrice, 0));
  const totalPayableEstimate = Math.round(
    selectedSlots.reduce((s, m) => s + m.estimatedPayable, 0)
  );
  const remainingAfterMenu = Math.round(remainingToPlan - totalMenuPlanned);

  return {
    dailyBudget: input.dailyBudget,
    alreadySpent: input.alreadySpent,
    availableToPlan: remainingToPlan,
    totalPlanned: totalMenuPlanned,
    totalPayableEstimate,
    remainingBudget: remainingAfterMenu,
    fitsMenuBudget: remainingAfterMenu >= 0,
    slots: selectedSlots,
    feeNote:
      'Menu prices fit your daily meal plan. Ordering items from different restaurants adds separate delivery/platform fees—bundling from one restaurant or pickup lowers final payable.',
  };
}

export async function getReplacementOptionsForSlot(params: {
  slot: PlannedMealSlot['slot'];
  maxPrice: number;
  foodPreference: 'VEG' | 'NON_VEG' | 'BOTH';
  allergies: string[];
  excludeFoodItemId?: string;
}) {
  const allItems = await prisma.foodItem.findMany({
    include: { restaurant: true },
    orderBy: { basePrice: 'asc' },
  });

  return allItems
    .filter((item) => {
      if (item.id === params.excludeFoodItemId) return false;
      if (params.foodPreference === 'VEG' && !item.isVeg) return false;
      if (violatesAllergy(item.allergens, params.allergies)) return false;
      return item.mealSlot === params.slot || item.mealSlot === 'ANY';
    })
    .map((item) => {
      const bill = calculateSingleItemPayable(item, item.restaurant, 1);
      return {
        foodItemId: item.id,
        foodName: item.name,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        calories: item.calories,
        restaurantId: item.restaurantId,
        restaurantName: item.restaurant.name,
        deliveryTimeMins: item.restaurant.deliveryTimeMins,
        menuPrice: item.basePrice,
        estimatedFees: bill.totalAmount - item.basePrice,
        estimatedPayable: bill.totalAmount,
        withinTarget: item.basePrice <= params.maxPrice,
      };
    })
    .slice(0, 12);
}

/**
 * Smart Budget Rescue (Feature 4)
 * Finds cheaper same-restaurant options, similar cross-restaurant options,
 * smaller combos, and valid coupons when a cart or item exceeds the student's budget.
 */
export async function findBudgetRescueOptions(params: {
  targetBudget: number;
  currentPayable: number;
  restaurantId?: string;
  referenceItemIds?: string[];
  foodPreference?: string;
  allergies?: string[];
}) {
  const excessAmount = Math.max(0, Math.round(params.currentPayable - params.targetBudget));
  const coupons = await prisma.coupon.findMany({ where: { isActive: true } });
  const allItems = await prisma.foodItem.findMany({
    include: { restaurant: true },
    orderBy: { basePrice: 'asc' },
  });

  const allergies = params.allergies || [];
  const vegOnly = params.foodPreference === 'VEG';

  const eligibleWithPayable = allItems
    .filter((item) => {
      if (vegOnly && !item.isVeg) return false;
      if (violatesAllergy(item.allergens, allergies)) return false;
      if (params.referenceItemIds?.includes(item.id)) return false;
      return true;
    })
    .map((item) => {
      // Find best active coupon for this single item if any
      const applicableCoupon = coupons.find((c) => item.basePrice >= c.minOrderAmount) || null;
      const baseBill = calculateSingleItemPayable(item, item.restaurant, 1, null);
      const couponBill = applicableCoupon
        ? calculateSingleItemPayable(item, item.restaurant, 1, applicableCoupon)
        : baseBill;

      return {
        foodItemId: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        isVeg: item.isVeg,
        cuisineTag: item.cuisineTag,
        mealSlot: item.mealSlot,
        restaurantId: item.restaurantId,
        restaurantName: item.restaurant.name,
        rating: item.restaurant.rating,
        deliveryTimeMins: item.restaurant.deliveryTimeMins,
        menuPrice: item.basePrice,
        actualPayable: baseBill.totalAmount,
        payableWithCoupon: couponBill.totalAmount,
        bestCouponCode: applicableCoupon ? applicableCoupon.code : null,
        savingsVsCurrent: Math.round(params.currentPayable - baseBill.totalAmount),
        fitsBudget: baseBill.totalAmount <= params.targetBudget,
        fitsWithCoupon: couponBill.totalAmount <= params.targetBudget,
      };
    });

  const withinBudget = eligibleWithPayable
    .filter((x) => x.fitsBudget || x.fitsWithCoupon)
    .sort((a, b) => a.actualPayable - b.actualPayable);

  const sameRestaurantCheaper = params.restaurantId
    ? eligibleWithPayable
        .filter((x) => x.restaurantId === params.restaurantId && x.actualPayable < params.currentPayable)
        .slice(0, 4)
    : [];

  const otherRestaurantsWithinBudget = withinBudget
    .filter((x) => !params.restaurantId || x.restaurantId !== params.restaurantId)
    .slice(0, 6);

  const smallerCombos = withinBudget
    .filter((x) => x.menuPrice <= 55)
    .slice(0, 4);

  return {
    targetBudget: Math.round(params.targetBudget),
    currentPayable: Math.round(params.currentPayable),
    excessAmount,
    exceedsBudget: excessAmount > 0,
    warningMessage:
      excessAmount > 0
        ? `Your selected meal exceeds your ₹${Math.round(params.targetBudget)} budget by ₹${excessAmount}.`
        : `Your selection fits within your ₹${Math.round(params.targetBudget)} budget.`,
    sameRestaurantCheaper,
    otherRestaurantsWithinBudget,
    smallerCombos,
    availableCoupons: coupons,
    groupSplitTip: `Splitting delivery & platform fees in Hostel Group Budget Mode can reduce your per-person fees by ₹15–₹22.`,
  };
}

/**
 * AI Food Decision Assistant (Feature 7)
 * Grounded strictly on real SQLite restaurants, menus, coupons, and user's budget/allergies.
 * Uses Gemini or OpenAI API if configured, and deterministic rule-based engine as reliable fallback.
 */
export async function runAiFoodAssistant(userId: string, message: string) {
  const [budgetSummary, profile, restaurants, coupons] = await Promise.all([
    getDailyBudgetSummary(userId),
    prisma.studentProfile.findUnique({ where: { userId } }),
    prisma.restaurant.findMany({ include: { foodItems: true } }),
    prisma.coupon.findMany({ where: { isActive: true } }),
  ]);

  let allergies: string[] = [];
  try {
    allergies = JSON.parse(profile?.allergies || '[]');
  } catch {
    allergies = [];
  }

  const lower = message.toLowerCase();

  // Extract explicit rupee budget from prompt if mentioned (e.g., "₹70", "under 50", "with 450")
  const moneyMatch = lower.match(/(?:₹|rs\.?|inr|under|below|have|only|with|budget)\s*(\d{2,4})/i) ||
    lower.match(/(\d{2,4})\s*(?:rupees|rs|inr|bucks)/i);
  const extractedBudget = moneyMatch ? parseInt(moneyMatch[1], 10) : null;

  // Detect group count (e.g., "three friends", "3 friends", "4 people")
  let groupCount = 1;
  if (/\b(three|3)\s*(friends|people|students|persons)\b/i.test(lower)) groupCount = 3;
  else if (/\b(four|4)\s*(friends|people|students|persons)\b/i.test(lower)) groupCount = 4;
  else if (/\b(two|2)\s*(friends|people|students|persons)\b/i.test(lower)) groupCount = 2;

  // Detect multi-day request (e.g., "next three days", "3 days")
  let numDays = 1;
  if (/\b(three|3)\s*days?\b/i.test(lower)) numDays = 3;
  else if (/\b(two|2)\s*days?\b/i.test(lower)) numDays = 2;

  // Detect dietary preference override
  const wantVeg = /\b(veg|vegetarian|pure veg)\b/i.test(lower) && !/\bnon[-\s]?veg\b/i.test(lower);
  const wantNonVeg = /\b(non[-\s]?veg|chicken|egg|mutton|biryani)\b/i.test(lower);
  const vegOnly = wantVeg || (profile?.foodPreference === 'VEG' && !wantNonVeg);

  // Detect meal slot
  let desiredSlot: 'BREAKFAST' | 'LUNCH' | 'SNACK' | 'DINNER' | null = null;
  if (/\bbreakfast|morning|tiffin\b/i.test(lower)) desiredSlot = 'BREAKFAST';
  else if (/\blunch|afternoon\b/i.test(lower)) desiredSlot = 'LUNCH';
  else if (/\bsnack|evening|tea\b/i.test(lower)) desiredSlot = 'SNACK';
  else if (/\bdinner|night|tonight\b/i.test(lower)) desiredSlot = 'DINNER';

  const effectiveBudget =
    extractedBudget !== null
      ? extractedBudget
      : Math.max(0, budgetSummary.remainingToday);

  // Flatten and compute real payable prices
  const candidates = restaurants.flatMap((rest) =>
    rest.foodItems
      .filter((item) => {
        if (vegOnly && !item.isVeg) return false;
        if (violatesAllergy(item.allergens, allergies)) return false;
        return true;
      })
      .map((item) => {
        const bill = calculateSingleItemPayable(item, rest, 1, null);
        // Check best coupon for 1 item
        const bestCoupon = coupons
          .filter((c) => item.basePrice >= c.minOrderAmount)
          .sort((a, b) => b.discountValue - a.discountValue)[0] || null;
        const billWithCoupon = bestCoupon
          ? calculateSingleItemPayable(item, rest, 1, bestCoupon)
          : bill;

        return {
          foodItemId: item.id,
          name: item.name,
          description: item.description,
          imageUrl: item.imageUrl,
          isVeg: item.isVeg,
          mealSlot: item.mealSlot,
          cuisineTag: item.cuisineTag,
          calories: item.calories,
          restaurantId: rest.id,
          restaurantName: rest.name,
          restaurantRating: rest.rating,
          deliveryTimeMins: rest.deliveryTimeMins,
          menuPrice: item.basePrice,
          actualPayable: bill.totalAmount,
          payableWithCoupon: billWithCoupon.totalAmount,
          couponCode: bestCoupon?.code || null,
          feesBreakdown: {
            deliveryFee: bill.deliveryFee,
            platformFee: bill.platformFee,
            packagingFee: bill.packagingFee,
            taxes: bill.taxes,
          },
        };
      })
  );

  // Special handling for multi-day request
  if (numDays > 1) {
    const perDayBudget = Math.round(effectiveBudget / numDays);
    const affordable = candidates
      .filter((c) => c.menuPrice <= Math.max(40, Math.round(perDayBudget * 0.45)))
      .sort((a, b) => a.actualPayable - b.actualPayable)
      .slice(0, 6);

    const reply = `For ${numDays} days with ₹${effectiveBudget} (₹${perDayBudget}/day), I recommend combining low-fee tiffin items and mini meals so your menu costs stay around ₹${perDayBudget - 25}/day with room for fees. Here are top verified budget picks from our local restaurants:`;

    return {
      engine: 'RULE_BASED_BUDGET_AI',
      usedLlm: false,
      budgetContext: {
        dailyLimit: budgetSummary.dailyLimit,
        spentToday: budgetSummary.spentToday,
        remainingToday: budgetSummary.remainingToday,
        analyzedBudget: effectiveBudget,
      },
      reply,
      recommendations: affordable.map((c) => ({
        ...c,
        whyRecommended: `Menu ₹${c.menuPrice} (Actual payable ₹${c.actualPayable}) — fits a ₹${perDayBudget}/day multi-day plan.`,
      })),
    };
  }

  // Special handling for group request
  if (groupCount > 1) {
    const perPersonBudget = Math.round(effectiveBudget / groupCount);
    const groupFits = candidates
      .filter((c) => {
        const groupSubtotal = c.menuPrice * groupCount;
        // Single shared delivery + platform fee across group!
        const estGroupPayable =
          groupSubtotal +
          c.feesBreakdown.deliveryFee +
          c.feesBreakdown.platformFee +
          c.feesBreakdown.packagingFee +
          Math.round(groupSubtotal * 0.05);
        return estGroupPayable <= effectiveBudget;
      })
      .sort((a, b) => b.restaurantRating - a.restaurantRating || a.menuPrice - b.menuPrice)
      .slice(0, 5);

    const reply =
      groupFits.length > 0
        ? `For ${groupCount} friends under ₹${effectiveBudget} (₹${perPersonBudget}/person), ordering together from one restaurant shares the delivery & platform fees! Here are the best verified options:`
        : `Finding ${groupCount} meals with delivery under ₹${effectiveBudget} is tight (₹${perPersonBudget}/person). Consider splitting a shared Hostel Group cart with a coupon like STUDENT20! Here are our lowest-cost picks:`;

    const list = groupFits.length > 0 ? groupFits : candidates.sort((a, b) => a.menuPrice - b.menuPrice).slice(0, 4);

    return {
      engine: 'RULE_BASED_BUDGET_AI',
      usedLlm: false,
      budgetContext: {
        dailyLimit: budgetSummary.dailyLimit,
        spentToday: budgetSummary.spentToday,
        remainingToday: budgetSummary.remainingToday,
        analyzedBudget: effectiveBudget,
      },
      reply,
      recommendations: list.map((c) => ({
        ...c,
        whyRecommended: `${groupCount}x = ₹${c.menuPrice * groupCount} food + shared delivery ₹${c.feesBreakdown.deliveryFee} • Great for group split!`,
      })),
    };
  }

  // Standard single-student request
  const scored = candidates
    .map((c) => {
      let score = 0;
      const fitsPayable = c.actualPayable <= effectiveBudget;
      const fitsCoupon = c.payableWithCoupon <= effectiveBudget;
      const fitsMenuOnly = c.menuPrice <= effectiveBudget;

      if (fitsPayable) score += 100;
      else if (fitsCoupon) score += 80;
      else if (fitsMenuOnly) score += 25;
      else score -= (c.actualPayable - effectiveBudget) * 2;

      if (desiredSlot && (c.mealSlot === desiredSlot || c.mealSlot === 'ANY')) {
        score += 35;
      }
      if (wantNonVeg && !c.isVeg) score += 25;
      score += c.restaurantRating * 5;
      score -= c.deliveryTimeMins * 0.3;

      return { ...c, fitsPayable, fitsCoupon, fitsMenuOnly, score };
    })
    .sort((a, b) => b.score - a.score);

  const fitting = scored.filter((s) => s.fitsPayable || s.fitsCoupon).slice(0, 5);
  const nearMatches = scored.slice(0, 4);
  const picks = fitting.length > 0 ? fitting : nearMatches;

  let reply = '';
  if (fitting.length > 0) {
    reply = `Based on your ₹${effectiveBudget} budget${desiredSlot ? ` for ${desiredSlot.toLowerCase()}` : ''}${vegOnly ? ' (Veg)' : ''}, I found ${fitting.length} verified meals whose actual payable price (including delivery, fees & GST) fits cleanly:`;
  } else {
    const cheapest = candidates.sort((a, b) => a.actualPayable - b.actualPayable)[0];
    reply = `No single delivered meal fits completely within ₹${effectiveBudget} once delivery, platform fees, and GST are included (our lowest total payable right now is ${cheapest?.name} at ₹${cheapest?.actualPayable} payable from ₹${cheapest?.menuPrice} menu price). Here are the closest affordable options—or start a Hostel Group order to split fees!`;
  }

  // Optional LLM phrasing enhancement ONLY using verified DB picks (never inventing items or prices)
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && picks.length > 0) {
    try {
      const llmReply = await generateGroundedGeminiSummary(geminiKey, {
        userMessage: message,
        effectiveBudget,
        dailySummary: budgetSummary,
        picks,
      });
      if (llmReply) {
        return {
          engine: 'GEMINI_GROUNDED_AI',
          usedLlm: true,
          budgetContext: {
            dailyLimit: budgetSummary.dailyLimit,
            spentToday: budgetSummary.spentToday,
            remainingToday: budgetSummary.remainingToday,
            analyzedBudget: effectiveBudget,
          },
          reply: llmReply,
          recommendations: picks.map((c) => ({
            ...c,
            whyRecommended: c.fitsPayable
              ? `Actual payable ₹${c.actualPayable} (Menu ₹${c.menuPrice}) fits your ₹${effectiveBudget} budget.`
              : `Menu ₹${c.menuPrice} → Payable ₹${c.actualPayable}${c.couponCode ? ` (₹${c.payableWithCoupon} with ${c.couponCode})` : ''}.`,
          })),
        };
      }
    } catch {
      // Fall back transparently to rule-based reply
    }
  }

  return {
    engine: 'RULE_BASED_BUDGET_AI',
    usedLlm: false,
    budgetContext: {
      dailyLimit: budgetSummary.dailyLimit,
      spentToday: budgetSummary.spentToday,
      remainingToday: budgetSummary.remainingToday,
      analyzedBudget: effectiveBudget,
    },
    reply,
    recommendations: picks.map((c) => ({
      ...c,
      whyRecommended: c.fitsPayable
        ? `Actual payable ₹${c.actualPayable} (Menu ₹${c.menuPrice}) fits your ₹${effectiveBudget} budget • ${c.restaurantRating}★`
        : `Menu ₹${c.menuPrice} → Payable ₹${c.actualPayable}${c.couponCode ? ` (₹${c.payableWithCoupon} with ${c.couponCode})` : ''}`,
    })),
  };
}

async function generateGroundedGeminiSummary(
  apiKey: string,
  context: {
    userMessage: string;
    effectiveBudget: number;
    dailySummary: { dailyLimit: number; spentToday: number; remainingToday: number };
    picks: Array<{
      name: string;
      restaurantName: string;
      menuPrice: number;
      actualPayable: number;
      deliveryTimeMins: number;
    }>;
  }
): Promise<string | null> {
  const prompt = `You are BudgetBite AI, a helpful student food budget assistant.
Student question: "${context.userMessage}"
Student budget: Daily limit ₹${context.dailySummary.dailyLimit}, spent ₹${context.dailySummary.spentToday}, target budget ₹${context.effectiveBudget}.
ONLY reference these exact verified menu items and prices (do NOT invent any restaurant, dish, or price):
${context.picks
  .map(
    (p, i) =>
      `${i + 1}. ${p.name} from ${p.restaurantName} — Menu ₹${p.menuPrice}, Actual Payable ₹${p.actualPayable}, ETA ${p.deliveryTimeMins} mins`
  )
  .join('\n')}
Write a concise, friendly 2-3 sentence response explaining why these options fit (or are the closest affordable choices).`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}
