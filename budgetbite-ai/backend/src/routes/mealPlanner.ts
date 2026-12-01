import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import {
  generateDailyMealPlan,
  getReplacementOptionsForSlot,
  PlannedMealSlot,
} from '../ai/recommendationEngine';
import { calculateSingleItemPayable } from '../utils/pricing';

const router = Router();

router.post('/generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = await prisma.studentProfile.findUnique({ where: { userId: req.userId! } });
    const budget = await prisma.budget.findUnique({ where: { userId: req.userId! } });

    const dailyBudget = Number(req.body?.dailyBudget ?? budget?.dailyLimit ?? 180);
    const alreadySpent = Math.max(0, Number(req.body?.alreadySpent ?? 0));
    const numMealsRaw = Number(req.body?.numMeals ?? 4);
    const numMeals = (numMealsRaw === 2 || numMealsRaw === 3 || numMealsRaw === 4 ? numMealsRaw : 4) as 2 | 3 | 4;
    const foodPreference = (req.body?.foodPreference || profile?.foodPreference || 'BOTH') as
      | 'VEG'
      | 'NON_VEG'
      | 'BOTH';

    let allergies: string[] = [];
    if (Array.isArray(req.body?.allergies)) {
      allergies = req.body.allergies;
    } else if (typeof req.body?.allergies === 'string' && req.body.allergies.trim()) {
      allergies = req.body.allergies
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean);
    } else {
      try {
        allergies = JSON.parse(profile?.allergies || '[]');
      } catch {
        allergies = [];
      }
    }

    const excludeIds: string[] = Array.isArray(req.body?.excludeIds) ? req.body.excludeIds : [];
    const plan = await generateDailyMealPlan(
      { dailyBudget, alreadySpent, numMeals, foodPreference, allergies },
      excludeIds
    );

    res.json({ plan });
  } catch (err) {
    console.error('Meal plan generate error:', err);
    res.status(500).json({ error: 'Failed to generate meal plan.' });
  }
});

router.post('/alternatives', requireAuth, async (req: AuthRequest, res) => {
  try {
    const slot = (req.body?.slot || 'LUNCH') as PlannedMealSlot['slot'];
    const maxPrice = Number(req.body?.maxPrice || 100);
    const foodPreference = (req.body?.foodPreference || 'BOTH') as 'VEG' | 'NON_VEG' | 'BOTH';
    const allergies: string[] = Array.isArray(req.body?.allergies) ? req.body.allergies : [];
    const excludeFoodItemId = req.body?.excludeFoodItemId ? String(req.body.excludeFoodItemId) : undefined;

    const options = await getReplacementOptionsForSlot({
      slot,
      maxPrice,
      foodPreference,
      allergies,
      excludeFoodItemId,
    });

    res.json({ options });
  } catch (err) {
    console.error('Meal alternatives error:', err);
    res.status(500).json({ error: 'Failed to load replacement options.' });
  }
});

router.post('/replace', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      currentSlots,
      slotToReplace,
      newFoodItemId,
      dailyBudget,
      alreadySpent,
    } = req.body as {
      currentSlots: PlannedMealSlot[];
      slotToReplace: PlannedMealSlot['slot'];
      newFoodItemId: string;
      dailyBudget: number;
      alreadySpent: number;
    };

    const newItem = await prisma.foodItem.findUnique({
      where: { id: newFoodItemId },
      include: { restaurant: true },
    });

    if (!newItem) {
      res.status(404).json({ error: 'Replacement food item not found.' });
      return;
    }

    const bill = calculateSingleItemPayable(newItem, newItem.restaurant, 1);
    const updatedSlots = (currentSlots || []).map((slot) => {
      if (slot.slot !== slotToReplace) return slot;
      return {
        ...slot,
        foodItemId: newItem.id,
        foodName: newItem.name,
        imageUrl: newItem.imageUrl,
        isVeg: newItem.isVeg,
        calories: newItem.calories,
        restaurantId: newItem.restaurantId,
        restaurantName: newItem.restaurant.name,
        deliveryTimeMins: newItem.restaurant.deliveryTimeMins,
        menuPrice: newItem.basePrice,
        estimatedFees: bill.totalAmount - newItem.basePrice,
        estimatedPayable: bill.totalAmount,
        reason: `Swapped by you • ${newItem.restaurant.rating}★ (${newItem.restaurant.deliveryTimeMins} mins)`,
      };
    });

    const availableToPlan = Math.max(0, Math.round(Number(dailyBudget) - Number(alreadySpent || 0)));
    const totalPlanned = Math.round(updatedSlots.reduce((s, m) => s + m.menuPrice, 0));
    const totalPayableEstimate = Math.round(
      updatedSlots.reduce((s, m) => s + m.estimatedPayable, 0)
    );
    const remainingBudget = Math.round(availableToPlan - totalPlanned);

    res.json({
      plan: {
        dailyBudget: Number(dailyBudget),
        alreadySpent: Number(alreadySpent || 0),
        availableToPlan,
        totalPlanned,
        totalPayableEstimate,
        remainingBudget,
        fitsMenuBudget: remainingBudget >= 0,
        slots: updatedSlots,
        feeNote:
          'Plan totals recalculated automatically. Bundle items from the same restaurant to minimize delivery & platform fees.',
      },
    });
  } catch (err) {
    console.error('Meal replace error:', err);
    res.status(500).json({ error: 'Failed to replace meal in plan.' });
  }
});

router.post('/save', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      title,
      dailyBudget,
      alreadySpent,
      foodPreference,
      allergies,
      numMeals,
      totalPlanned,
      totalPayableEstimate,
      remainingBudget,
      slots,
    } = req.body;

    const saved = await prisma.mealPlan.create({
      data: {
        userId: req.userId!,
        title: title || `₹${dailyBudget} Daily Meal Plan`,
        dateStr: new Date().toISOString().slice(0, 10),
        dailyBudget: Number(dailyBudget),
        alreadySpent: Number(alreadySpent || 0),
        foodPreference: String(foodPreference || 'BOTH'),
        allergies: JSON.stringify(allergies || []),
        numMeals: Number(numMeals || slots?.length || 3),
        totalPlanned: Number(totalPlanned || 0),
        totalPayableEstimate: Number(totalPayableEstimate || 0),
        remainingBudget: Number(remainingBudget || 0),
        slotsJson: JSON.stringify(slots || []),
      },
    });

    res.status(201).json({ mealPlan: saved });
  } catch (err) {
    console.error('Save meal plan error:', err);
    res.status(500).json({ error: 'Failed to save meal plan.' });
  }
});

router.get('/saved', requireAuth, async (req: AuthRequest, res) => {
  try {
    const plans = await prisma.mealPlan.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json({
      mealPlans: plans.map((p) => ({
        ...p,
        slots: JSON.parse(p.slotsJson || '[]'),
      })),
    });
  } catch (err) {
    console.error('Get saved meal plans error:', err);
    res.status(500).json({ error: 'Failed to load saved meal plans.' });
  }
});

export default router;
