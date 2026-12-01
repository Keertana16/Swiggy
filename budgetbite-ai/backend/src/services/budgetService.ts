import { prisma } from '../utils/prisma';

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

export async function ensureUserBudget(userId: string) {
  let budget = await prisma.budget.findUnique({ where: { userId } });
  if (!budget) {
    budget = await prisma.budget.create({
      data: {
        userId,
        dailyLimit: 150,
        breakfastLimit: 30,
        lunchLimit: 60,
        dinnerLimit: 40,
        reserveLimit: 20,
        weeklyLimit: 1050,
        monthlyLimit: 4500,
      },
    });
  }
  return budget;
}

export async function getDailyBudgetSummary(userId: string): Promise<DailyBudgetSummary> {
  const budget = await ensureUserBudget(userId);
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const todayTxns = await prisma.budgetTransaction.findMany({
    where: {
      userId,
      createdAt: { gte: startOfDay },
    },
    orderBy: { createdAt: 'desc' },
  });

  const mealTotals = { BREAKFAST: 0, LUNCH: 0, SNACK: 0, DINNER: 0 };
  let spentToday = 0;

  for (const tx of todayTxns) {
    spentToday += tx.amount;
    const key = tx.mealType as keyof typeof mealTotals;
    if (key in mealTotals) {
      mealTotals[key] += tx.amount;
    } else {
      mealTotals.LUNCH += tx.amount;
    }
  }

  spentToday = Math.round(spentToday);
  const remainingToday = Math.round(budget.dailyLimit - spentToday);
  const percentUsedToday =
    budget.dailyLimit > 0 ? Math.min(100, Math.round((spentToday / budget.dailyLimit) * 100)) : 0;

  let status: 'HEALTHY' | 'WARNING' | 'EXCEEDED' = 'HEALTHY';
  let statusMessage = `You have spent ₹${spentToday} out of ₹${budget.dailyLimit}. You have ₹${Math.max(0, remainingToday)} remaining for today's meals.`;

  if (remainingToday < 0) {
    status = 'EXCEEDED';
    statusMessage = `You exceeded today's ₹${budget.dailyLimit} budget by ₹${Math.abs(remainingToday)}. Try Smart Budget Rescue on your next meal.`;
  } else if (percentUsedToday >= 75) {
    status = 'WARNING';
    statusMessage = `Heads up! You've used ${percentUsedToday}% of today's budget. ₹${remainingToday} remaining for today's meals.`;
  }

  return {
    dailyLimit: budget.dailyLimit,
    breakfastLimit: budget.breakfastLimit,
    lunchLimit: budget.lunchLimit,
    dinnerLimit: budget.dinnerLimit,
    reserveLimit: budget.reserveLimit,
    weeklyLimit: budget.weeklyLimit,
    monthlyLimit: budget.monthlyLimit,
    spentToday,
    remainingToday,
    percentUsedToday,
    status,
    statusMessage,
    mealWiseToday: {
      BREAKFAST: { spent: Math.round(mealTotals.BREAKFAST), limit: budget.breakfastLimit },
      LUNCH: { spent: Math.round(mealTotals.LUNCH), limit: budget.lunchLimit },
      SNACK: { spent: Math.round(mealTotals.SNACK), limit: budget.reserveLimit },
      DINNER: { spent: Math.round(mealTotals.DINNER), limit: budget.dinnerLimit },
    },
  };
}

export async function getBudgetForecastAndInsights(userId: string) {
  const budget = await ensureUserBudget(userId);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const daysRemaining = Math.max(0, daysInMonth - dayOfMonth);

  const monthTxns = await prisma.budgetTransaction.findMany({
    where: {
      userId,
      createdAt: { gte: startOfMonth },
    },
    orderBy: { createdAt: 'asc' },
  });

  const allOrders = await prisma.order.findMany({
    where: { userId },
    include: {
      restaurant: true,
      items: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const spentThisMonth = Math.round(monthTxns.reduce((s, t) => s + t.amount, 0));
  const remainingMonth = Math.round(budget.monthlyLimit - spentThisMonth);
  const activeDaysElapsed = Math.max(1, dayOfMonth);
  const avgDailySpend = Math.round(spentThisMonth / activeDaysElapsed);
  const recommendedDailyLimit =
    daysRemaining > 0 ? Math.max(0, Math.round(remainingMonth / daysRemaining)) : Math.max(0, remainingMonth);
  const estimatedMonthEndSpend = Math.round(avgDailySpend * daysInMonth);
  const projectedVariance = Math.round(estimatedMonthEndSpend - budget.monthlyLimit);
  const likelyToExceed = projectedVariance > 0;

  // Week-over-week comparison
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(now.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const allRecentTxns = await prisma.budgetTransaction.findMany({
    where: { userId, createdAt: { gte: fourteenDaysAgo } },
    orderBy: { createdAt: 'asc' },
  });

  let thisWeekSpend = 0;
  let lastWeekSpend = 0;
  for (const tx of allRecentTxns) {
    if (tx.createdAt >= sevenDaysAgo) {
      thisWeekSpend += tx.amount;
    } else {
      lastWeekSpend += tx.amount;
    }
  }
  thisWeekSpend = Math.round(thisWeekSpend);
  lastWeekSpend = Math.round(lastWeekSpend);
  const weekDiff = thisWeekSpend - lastWeekSpend;

  // Build 7-day chart series
  const weeklyChart: Array<{ day: string; spent: number; budget: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const dayStart = new Date(d);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(d);
    dayEnd.setHours(23, 59, 59, 999);
    const daySum = allRecentTxns
      .filter((t) => t.createdAt >= dayStart && t.createdAt <= dayEnd)
      .reduce((s, t) => s + t.amount, 0);
    weeklyChart.push({
      day: label,
      spent: Math.round(daySum),
      budget: budget.dailyLimit,
    });
  }

  // Monthly cumulative trend chart (grouped in 5-day buckets or days up to today)
  const monthlyChart: Array<{ date: string; actual: number; projectedBudget: number }> = [];
  let cumulative = 0;
  const dailyBudgetIdeal = budget.monthlyLimit / daysInMonth;
  for (let d = 1; d <= dayOfMonth; d++) {
    const daySum = monthTxns
      .filter((t) => t.createdAt.getDate() === d)
      .reduce((s, t) => s + t.amount, 0);
    cumulative += daySum;
    monthlyChart.push({
      date: `Day ${d}`,
      actual: Math.round(cumulative),
      projectedBudget: Math.round(dailyBudgetIdeal * d),
    });
  }

  // Veg vs Non-Veg & Meal-wise stats
  let vegSpend = 0;
  let nonVegSpend = 0;
  const mealWiseMonth: Record<string, { total: number; count: number }> = {
    BREAKFAST: { total: 0, count: 0 },
    LUNCH: { total: 0, count: 0 },
    SNACK: { total: 0, count: 0 },
    DINNER: { total: 0, count: 0 },
  };

  let mostExpensiveMeal: { description: string; amount: number; date: string } | null = null;
  for (const tx of monthTxns) {
    if (tx.isVeg) vegSpend += tx.amount;
    else nonVegSpend += tx.amount;

    const mKey = tx.mealType in mealWiseMonth ? tx.mealType : 'LUNCH';
    mealWiseMonth[mKey].total += tx.amount;
    mealWiseMonth[mKey].count += 1;

    if (!mostExpensiveMeal || tx.amount > mostExpensiveMeal.amount) {
      mostExpensiveMeal = {
        description: tx.description,
        amount: Math.round(tx.amount),
        date: tx.createdAt.toISOString(),
      };
    }
  }

  // Most ordered food & favourite restaurant from real orders
  const foodCounts = new Map<string, { name: string; count: number; totalSpent: number }>();
  const restCounts = new Map<string, { id: string; name: string; count: number; totalSpent: number }>();

  for (const order of allOrders) {
    const rPrev = restCounts.get(order.restaurantId) || {
      id: order.restaurantId,
      name: order.restaurant.name,
      count: 0,
      totalSpent: 0,
    };
    rPrev.count += 1;
    rPrev.totalSpent += order.totalAmount;
    restCounts.set(order.restaurantId, rPrev);

    for (const item of order.items) {
      const fPrev = foodCounts.get(item.nameSnapshot) || {
        name: item.nameSnapshot,
        count: 0,
        totalSpent: 0,
      };
      fPrev.count += item.quantity;
      fPrev.totalSpent += item.lineTotal;
      foodCounts.set(item.nameSnapshot, fPrev);
    }
  }

  const mostOrderedFood =
    Array.from(foodCounts.values()).sort((a, b) => b.count - a.count)[0] || null;
  const favouriteRestaurant =
    Array.from(restCounts.values()).sort((a, b) => b.count - a.count)[0] || null;

  const avgMealCost =
    monthTxns.length > 0 ? Math.round(spentThisMonth / monthTxns.length) : 0;
  const totalCouponSavings = Math.round(allOrders.reduce((s, o) => s + o.discount, 0));

  const lunchAvg =
    mealWiseMonth.LUNCH.count > 0
      ? Math.round(mealWiseMonth.LUNCH.total / mealWiseMonth.LUNCH.count)
      : 0;

  // Dynamic human-readable insights from actual data
  const insights: string[] = [];
  if (weekDiff > 0) {
    insights.push(`You spent ₹${weekDiff} more this week than last week.`);
  } else if (weekDiff < 0) {
    insights.push(`Great discipline! You saved ₹${Math.abs(weekDiff)} this week compared to last week.`);
  } else {
    insights.push(`Your weekly spending is steady at ₹${thisWeekSpend}.`);
  }

  if (lunchAvg > 0) {
    insights.push(`Your average lunch cost this month is ₹${lunchAvg}.`);
  }

  if (likelyToExceed) {
    insights.push(
      `At ₹${avgDailySpend}/day, you may exceed your ₹${budget.monthlyLimit} monthly budget by ₹${projectedVariance}. Choosing ₹50–₹65 tiffin meals on 3 days could save ~₹150.`
    );
  } else {
    insights.push(
      `You are on track to save ~₹${Math.abs(projectedVariance)} against your ₹${budget.monthlyLimit} monthly budget.`
    );
  }

  if (totalCouponSavings > 0) {
    insights.push(`You have already saved ₹${totalCouponSavings} using student coupons on BudgetBite.`);
  }

  const forecastMessage = likelyToExceed
    ? `At your current spending rate (₹${avgDailySpend}/day), you may exceed your monthly budget by ₹${projectedVariance}.`
    : `You are on track! At ₹${avgDailySpend}/day, you are projected to finish ₹${Math.abs(projectedVariance)} under your monthly budget.`;

  return {
    monthly: {
      monthlyLimit: budget.monthlyLimit,
      weeklyLimit: budget.weeklyLimit,
      spentThisMonth,
      remainingMonth,
      daysInMonth,
      dayOfMonth,
      daysRemaining,
      avgDailySpend,
      recommendedDailyLimit,
      estimatedMonthEndSpend,
      projectedVariance,
      likelyToExceed,
      forecastMessage,
      thisWeekSpend,
      lastWeekSpend,
      weekDiff,
      budgetUtilisationPercent:
        budget.monthlyLimit > 0
          ? Math.min(100, Math.round((spentThisMonth / budget.monthlyLimit) * 100))
          : 0,
    },
    charts: {
      weeklyChart,
      monthlyChart,
      vegVsNonVeg: [
        { name: 'Vegetarian', value: Math.round(vegSpend), color: '#16A34A' },
        { name: 'Non-Veg', value: Math.round(nonVegSpend), color: '#FC8019' },
      ],
      mealWise: Object.entries(mealWiseMonth).map(([meal, data]) => ({
        meal,
        total: Math.round(data.total),
        count: data.count,
      })),
    },
    analytics: {
      mostOrderedFood,
      favouriteRestaurant,
      avgMealCost,
      mostExpensiveMeal,
      estimatedSavings: totalCouponSavings + Math.max(0, lastWeekSpend - thisWeekSpend),
      totalCouponSavings,
      totalTransactionsCount: monthTxns.length,
    },
    insights,
    suggestions: [
      recommendedDailyLimit < avgDailySpend
        ? `Cap daily orders at ₹${recommendedDailyLimit}/day for the remaining ${daysRemaining} days.`
        : `Keep daily orders under ₹${recommendedDailyLimit}/day to maintain your savings buffer.`,
      `Group orders with hostel friends share the ₹20–₹25 delivery fee across 3–4 students, saving ~₹15 per meal.`,
      `Check "Actual Payable Price" before checkout—tiffin items under ₹45 from nearby spots keep fees low.`,
    ],
  };
}
