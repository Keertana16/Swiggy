import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import {
  findBudgetRescueOptions,
  runAiFoodAssistant,
} from '../ai/recommendationEngine';
import { getDailyBudgetSummary } from '../services/budgetService';
import { calculateSingleItemPayable, inferMealTypeByTime, violatesAllergy } from '../utils/pricing';

const router = Router();

router.post('/chat', requireAuth, async (req: AuthRequest, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) {
      res.status(400).json({ error: 'Please enter a message for the AI assistant.' });
      return;
    }
    const result = await runAiFoodAssistant(req.userId!, message);
    res.json(result);
  } catch (err) {
    console.error('AI chat error:', err);
    res.status(500).json({ error: 'Failed to get AI food recommendation.' });
  }
});

router.post('/recommendations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [budgetSummary, profile, restaurants] = await Promise.all([
      getDailyBudgetSummary(req.userId!),
      prisma.studentProfile.findUnique({ where: { userId: req.userId! } }),
      prisma.restaurant.findMany({ include: { foodItems: true } }),
    ]);

    let allergies: string[] = [];
    try {
      allergies = JSON.parse(profile?.allergies || '[]');
    } catch {
      allergies = [];
    }

    const vegOnly = profile?.foodPreference === 'VEG';
    const currentSlot = inferMealTypeByTime();
    const targetBudget = Number(req.body?.budget ?? Math.max(40, budgetSummary.remainingToday));

    const candidates = restaurants.flatMap((rest) =>
      rest.foodItems
        .filter((item) => {
          if (vegOnly && !item.isVeg) return false;
          if (violatesAllergy(item.allergens, allergies)) return false;
          return true;
        })
        .map((item) => {
          const bill = calculateSingleItemPayable(item, rest, 1);
          let score = 0;
          if (bill.totalAmount <= targetBudget) score += 80;
          if (item.mealSlot === currentSlot) score += 25;
          score += rest.rating * 5;
          score -= bill.totalAmount * 0.15;

          return {
            foodItemId: item.id,
            name: item.name,
            imageUrl: item.imageUrl,
            isVeg: item.isVeg,
            mealSlot: item.mealSlot,
            restaurantId: rest.id,
            restaurantName: rest.name,
            deliveryTimeMins: rest.deliveryTimeMins,
            rating: rest.rating,
            menuPrice: item.basePrice,
            actualPayable: bill.totalAmount,
            fitsRemainingBudget: bill.totalAmount <= targetBudget,
            score,
          };
        })
    );

    const topPicks = candidates.sort((a, b) => b.score - a.score).slice(0, 6);
    res.json({
      currentMealSlot: currentSlot,
      remainingBudget: budgetSummary.remainingToday,
      recommendations: topPicks,
    });
  } catch (err) {
    console.error('AI recommendations error:', err);
    res.status(500).json({ error: 'Failed to fetch AI recommendations.' });
  }
});

router.post('/budget-rescue', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [budgetSummary, profile] = await Promise.all([
      getDailyBudgetSummary(req.userId!),
      prisma.studentProfile.findUnique({ where: { userId: req.userId! } }),
    ]);

    let allergies: string[] = [];
    try {
      allergies = JSON.parse(profile?.allergies || '[]');
    } catch {
      allergies = [];
    }

    const targetBudget =
      req.body?.targetBudget !== undefined
        ? Number(req.body.targetBudget)
        : Math.max(0, budgetSummary.remainingToday);
    const currentPayable = Number(req.body?.currentPayable ?? 0);
    const restaurantId = req.body?.restaurantId ? String(req.body.restaurantId) : undefined;
    const referenceItemIds = Array.isArray(req.body?.referenceItemIds)
      ? req.body.referenceItemIds
      : [];

    const rescue = await findBudgetRescueOptions({
      targetBudget,
      currentPayable,
      restaurantId,
      referenceItemIds,
      foodPreference: profile?.foodPreference,
      allergies,
    });

    res.json({ rescue });
  } catch (err) {
    console.error('Budget rescue error:', err);
    res.status(500).json({ error: 'Failed to compute budget rescue options.' });
  }
});

export default router;
