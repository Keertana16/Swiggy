import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { calculateBillBreakdown } from '../utils/pricing';
import { getDailyBudgetSummary } from '../services/budgetService';

const router = Router();

async function buildCartResponse(userId: string) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      restaurant: true,
      items: {
        include: {
          foodItem: {
            include: { restaurant: true },
          },
        },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: {
        restaurant: true,
        items: {
          include: {
            foodItem: { include: { restaurant: true } },
          },
        },
      },
    });
  }

  const coupons = await prisma.coupon.findMany({ where: { isActive: true } });
  const activeCoupon = cart.couponCode
    ? coupons.find((c) => c.code === cart!.couponCode) || null
    : null;

  const bill = cart.restaurant
    ? calculateBillBreakdown(
        cart.items.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
        cart.restaurant,
        activeCoupon
      )
    : calculateBillBreakdown([], { deliveryFee: 0, platformFee: 0, packagingFee: 0 }, null);

  const budgetSummary = await getDailyBudgetSummary(userId);
  const exceedsRemainingBudget =
    bill.totalAmount > 0 && bill.totalAmount > budgetSummary.remainingToday;
  const excessAmount = exceedsRemainingBudget
    ? Math.round(bill.totalAmount - Math.max(0, budgetSummary.remainingToday))
    : 0;

  return {
    cart: {
      id: cart.id,
      restaurantId: cart.restaurantId,
      restaurant: cart.restaurant,
      couponCode: cart.couponCode,
      items: cart.items.map((i) => ({
        id: i.id,
        foodItemId: i.foodItemId,
        name: i.foodItem.name,
        imageUrl: i.foodItem.imageUrl,
        isVeg: i.foodItem.isVeg,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: Math.round(i.unitPrice * i.quantity),
        customizations: JSON.parse(i.customizationsJson || '[]'),
      })),
    },
    bill,
    availableCoupons: coupons,
    budgetCheck: {
      dailyLimit: budgetSummary.dailyLimit,
      spentToday: budgetSummary.spentToday,
      remainingToday: budgetSummary.remainingToday,
      exceedsRemainingBudget,
      excessAmount,
      warningMessage: exceedsRemainingBudget
        ? `Your selected cart (₹${bill.totalAmount} payable) exceeds your remaining ₹${Math.max(0, budgetSummary.remainingToday)} daily budget by ₹${excessAmount}.`
        : null,
    },
  };
}

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const payload = await buildCartResponse(req.userId!);
    res.json(payload);
  } catch (err) {
    console.error('Get cart error:', err);
    res.status(500).json({ error: 'Failed to load cart.' });
  }
});

router.post('/items', requireAuth, async (req: AuthRequest, res) => {
  try {
    const foodItemId = String(req.body?.foodItemId || '');
    const quantity = Math.max(1, Number(req.body?.quantity || 1));
    const customizations = Array.isArray(req.body?.customizations) ? req.body.customizations : [];
    const replaceRestaurant = Boolean(req.body?.replaceRestaurant);

    const foodItem = await prisma.foodItem.findUnique({
      where: { id: foodItemId },
      include: { restaurant: true },
    });

    if (!foodItem) {
      res.status(404).json({ error: 'Food item not found.' });
      return;
    }

    let cart = await prisma.cart.findUnique({
      where: { userId: req.userId! },
      include: { items: true },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: req.userId! },
        include: { items: true },
      });
    }

    if (
      cart.restaurantId &&
      cart.restaurantId !== foodItem.restaurantId &&
      cart.items.length > 0
    ) {
      if (!replaceRestaurant) {
        res.status(409).json({
          code: 'DIFFERENT_RESTAURANT',
          error: `Your cart has items from another restaurant. Clear cart and add from ${foodItem.restaurant.name}?`,
          newRestaurantName: foodItem.restaurant.name,
        });
        return;
      }
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({
        where: { id: cart.id },
        data: { restaurantId: foodItem.restaurantId, couponCode: null },
      });
    } else if (!cart.restaurantId || cart.items.length === 0) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { restaurantId: foodItem.restaurantId },
      });
    }

    const customizationExtra = customizations.reduce(
      (sum: number, c: { price?: number }) => sum + Number(c?.price || 0),
      0
    );
    const unitPrice = Math.round(foodItem.basePrice + customizationExtra);
    const customizationsJson = JSON.stringify(customizations);

    const existingSame = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        foodItemId: foodItem.id,
        customizationsJson,
      },
    });

    if (existingSame) {
      await prisma.cartItem.update({
        where: { id: existingSame.id },
        data: { quantity: existingSame.quantity + quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          foodItemId: foodItem.id,
          quantity,
          customizationsJson,
          unitPrice,
        },
      });
    }

    const payload = await buildCartResponse(req.userId!);
    res.status(201).json(payload);
  } catch (err) {
    console.error('Add to cart error:', err);
    res.status(500).json({ error: 'Failed to add item to cart.' });
  }
});

router.put('/items/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const quantity = Number(req.body?.quantity);
    const cart = await prisma.cart.findUnique({ where: { userId: req.userId! } });
    if (!cart) {
      res.status(404).json({ error: 'Cart not found.' });
      return;
    }

    const itemId = String(req.params.id);
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });
    if (!item) {
      res.status(404).json({ error: 'Cart item not found.' });
      return;
    }

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity },
      });
    }

    const remainingCount = await prisma.cartItem.count({ where: { cartId: cart.id } });
    if (remainingCount === 0) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { restaurantId: null, couponCode: null },
      });
    }

    const payload = await buildCartResponse(req.userId!);
    res.json(payload);
  } catch (err) {
    console.error('Update cart item error:', err);
    res.status(500).json({ error: 'Failed to update cart item.' });
  }
});

router.delete('/items/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.userId! } });
    if (!cart) {
      res.status(404).json({ error: 'Cart not found.' });
      return;
    }

    await prisma.cartItem.deleteMany({
      where: { id: String(req.params.id), cartId: cart.id },
    });

    const remainingCount = await prisma.cartItem.count({ where: { cartId: cart.id } });
    if (remainingCount === 0) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { restaurantId: null, couponCode: null },
      });
    }

    const payload = await buildCartResponse(req.userId!);
    res.json(payload);
  } catch (err) {
    console.error('Delete cart item error:', err);
    res.status(500).json({ error: 'Failed to remove item from cart.' });
  }
});

router.post('/coupon', requireAuth, async (req: AuthRequest, res) => {
  try {
    const code = req.body?.code ? String(req.body.code).toUpperCase().trim() : null;
    const cart = await prisma.cart.findUnique({
      where: { userId: req.userId! },
      include: { items: true },
    });
    if (!cart) {
      res.status(404).json({ error: 'Cart not found.' });
      return;
    }

    if (!code) {
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      const payload = await buildCartResponse(req.userId!);
      res.json(payload);
      return;
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon || !coupon.isActive) {
      res.status(400).json({ error: `Coupon code "${code}" is invalid or inactive.` });
      return;
    }

    const subtotal = cart.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    if (subtotal < coupon.minOrderAmount) {
      res.status(400).json({
        error: `Add ₹${Math.ceil(coupon.minOrderAmount - subtotal)} more to apply ${coupon.code} (min order ₹${coupon.minOrderAmount}).`,
      });
      return;
    }

    await prisma.cart.update({
      where: { id: cart.id },
      data: { couponCode: coupon.code },
    });

    const payload = await buildCartResponse(req.userId!);
    res.json(payload);
  } catch (err) {
    console.error('Apply coupon error:', err);
    res.status(500).json({ error: 'Failed to apply coupon.' });
  }
});

router.delete('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.userId! } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cart.update({
        where: { id: cart.id },
        data: { restaurantId: null, couponCode: null },
      });
    }
    const payload = await buildCartResponse(req.userId!);
    res.json(payload);
  } catch (err) {
    console.error('Clear cart error:', err);
    res.status(500).json({ error: 'Failed to clear cart.' });
  }
});

export default router;
