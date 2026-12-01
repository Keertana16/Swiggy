import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import {
  ensureUserBudget,
  getBudgetForecastAndInsights,
  getDailyBudgetSummary,
} from '../services/budgetService';

const router = Router();

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const summary = await getDailyBudgetSummary(req.userId!);
    res.json({ budget: summary });
  } catch (err) {
    console.error('Get budget error:', err);
    res.status(500).json({ error: 'Failed to fetch budget summary.' });
  }
});

router.put('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const current = await ensureUserBudget(req.userId!);
    const {
      dailyLimit,
      breakfastLimit,
      lunchLimit,
      dinnerLimit,
      reserveLimit,
      weeklyLimit,
      monthlyLimit,
    } = req.body;

    const nextDaily = dailyLimit !== undefined ? Math.max(20, Number(dailyLimit)) : current.dailyLimit;

    await prisma.budget.update({
      where: { userId: req.userId! },
      data: {
        dailyLimit: nextDaily,
        breakfastLimit:
          breakfastLimit !== undefined ? Math.max(0, Number(breakfastLimit)) : current.breakfastLimit,
        lunchLimit: lunchLimit !== undefined ? Math.max(0, Number(lunchLimit)) : current.lunchLimit,
        dinnerLimit: dinnerLimit !== undefined ? Math.max(0, Number(dinnerLimit)) : current.dinnerLimit,
        reserveLimit:
          reserveLimit !== undefined ? Math.max(0, Number(reserveLimit)) : current.reserveLimit,
        weeklyLimit: weeklyLimit !== undefined ? Math.max(50, Number(weeklyLimit)) : current.weeklyLimit,
        monthlyLimit:
          monthlyLimit !== undefined ? Math.max(200, Number(monthlyLimit)) : current.monthlyLimit,
      },
    });

    const summary = await getDailyBudgetSummary(req.userId!);
    res.json({ budget: summary });
  } catch (err) {
    console.error('Update budget error:', err);
    res.status(500).json({ error: 'Failed to update budget limits.' });
  }
});

router.get('/transactions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const limit = Math.min(100, Number(req.query.limit || 40));
    const transactions = await prisma.budgetTransaction.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json({ transactions });
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ error: 'Failed to load budget transactions.' });
  }
});

router.post('/transactions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const amount = Number(req.body?.amount);
    const mealType = String(req.body?.mealType || 'SNACK').toUpperCase();
    const description = String(req.body?.description || '').trim();
    const isVeg = req.body?.isVeg !== false;

    if (!amount || amount <= 0 || !description) {
      res.status(400).json({ error: 'Valid amount and description are required.' });
      return;
    }

    const tx = await prisma.budgetTransaction.create({
      data: {
        userId: req.userId!,
        amount: Math.round(amount),
        mealType,
        category: 'Manual Meal Log',
        description,
        isVeg,
      },
    });

    const summary = await getDailyBudgetSummary(req.userId!);
    res.status(201).json({ transaction: tx, budget: summary });
  } catch (err) {
    console.error('Add transaction error:', err);
    res.status(500).json({ error: 'Failed to record expense.' });
  }
});

router.get('/forecast', requireAuth, async (req: AuthRequest, res) => {
  try {
    const forecast = await getBudgetForecastAndInsights(req.userId!);
    res.json(forecast);
  } catch (err) {
    console.error('Get forecast error:', err);
    res.status(500).json({ error: 'Failed to generate budget forecast.' });
  }
});

export default router;
