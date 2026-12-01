import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { calculateBillBreakdown, inferMealTypeByTime } from '../utils/pricing';
import { getDailyBudgetSummary } from '../services/budgetService';

const router = Router();

const ORDER_STAGES = [
  'ORDER_PLACED',
  'RESTAURANT_CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const addressId = req.body?.addressId ? String(req.body.addressId) : null;
    const customAddress = req.body?.addressText ? String(req.body.addressText).trim() : null;
    const paymentMethod = String(req.body?.paymentMethod || 'UPI_SIMULATED');
    const mealType = String(req.body?.mealType || inferMealTypeByTime()).toUpperCase();

    const cart = await prisma.cart.findUnique({
      where: { userId: req.userId! },
      include: {
        restaurant: true,
        items: { include: { foodItem: true } },
      },
    });

    if (!cart || !cart.restaurant || cart.items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty. Add food items before placing an order.' });
      return;
    }

    let addressSnapshot = customAddress || '';
    let resolvedAddressId: string | null = null;
    if (addressId) {
      const addr = await prisma.address.findFirst({
        where: { id: addressId, userId: req.userId! },
      });
      if (addr) {
        resolvedAddressId = addr.id;
        addressSnapshot = `${addr.label} — ${addr.fullAddress}`;
      }
    }
    if (!addressSnapshot) {
      const defaultAddr = await prisma.address.findFirst({
        where: { userId: req.userId! },
        orderBy: { isDefault: 'desc' },
      });
      addressSnapshot = defaultAddr
        ? `${defaultAddr.label} — ${defaultAddr.fullAddress}`
        : 'Hostel Block B, Main Campus';
      resolvedAddressId = defaultAddr?.id || null;
    }

    const coupon = cart.couponCode
      ? await prisma.coupon.findUnique({ where: { code: cart.couponCode } })
      : null;

    const bill = calculateBillBreakdown(
      cart.items.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
      cart.restaurant,
      coupon
    );

    const orderNumber = `BB-${Date.now().toString().slice(-6)}`;
    const allVeg = cart.items.every((i) => i.foodItem.isVeg);
    const summaryLabel =
      cart.items.length === 1
        ? `${cart.items[0].foodItem.name} (${cart.restaurant.name})`
        : `${cart.items[0].foodItem.name} + ${cart.items.length - 1} more (${cart.restaurant.name})`;

    // Create Order + BudgetTransaction atomically ONLY upon confirmed simulated order
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: req.userId!,
          restaurantId: cart.restaurantId!,
          addressId: resolvedAddressId,
          addressSnapshot,
          status: 'ORDER_PLACED',
          mealType,
          itemsSubtotal: bill.itemsSubtotal,
          deliveryFee: bill.deliveryFee,
          platformFee: bill.platformFee,
          packagingFee: bill.packagingFee,
          taxes: bill.taxes,
          discount: bill.discount,
          totalAmount: bill.totalAmount,
          couponCode: bill.couponCode,
          paymentMethod,
          paymentStatus: 'SIMULATED_PAID',
          isSimulated: true,
          estimatedMins: cart.restaurant!.deliveryTimeMins,
          items: {
            create: cart.items.map((item) => ({
              foodItemId: item.foodItemId,
              nameSnapshot: item.foodItem.name,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              customizationsJson: item.customizationsJson,
              lineTotal: Math.round(item.unitPrice * item.quantity),
            })),
          },
        },
        include: {
          restaurant: true,
          items: true,
        },
      });

      await tx.budgetTransaction.create({
        data: {
          userId: req.userId!,
          orderId: created.id,
          amount: bill.totalAmount,
          mealType,
          category: 'Food Order',
          description: summaryLabel,
          isVeg: allVeg,
        },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({
        where: { id: cart.id },
        data: { restaurantId: null, couponCode: null },
      });

      return created;
    });

    const budgetSummary = await getDailyBudgetSummary(req.userId!);
    res.status(201).json({ order, budget: budgetSummary });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to confirm order.' });
  }
});

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.userId! },
      include: {
        restaurant: true,
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ orders });
  } catch (err) {
    console.error('Get orders error:', err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.userId! },
      include: {
        restaurant: true,
        items: {
          include: { foodItem: true },
        },
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    res.json({ order, stages: ORDER_STAGES });
  } catch (err) {
    console.error('Get order error:', err);
    res.status(500).json({ error: 'Failed to load order details.' });
  }
});

router.post('/:id/advance', requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.userId! },
    });
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const idx = ORDER_STAGES.indexOf(order.status);
    const nextStatus =
      idx >= 0 && idx < ORDER_STAGES.length - 1
        ? ORDER_STAGES[idx + 1]
        : ORDER_STAGES[ORDER_STAGES.length - 1];

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: nextStatus },
      include: {
        restaurant: true,
        items: { include: { foodItem: true } },
      },
    });

    res.json({ order: updated, stages: ORDER_STAGES });
  } catch (err) {
    console.error('Advance order error:', err);
    res.status(500).json({ error: 'Failed to update simulated order status.' });
  }
});

router.post('/:id/reorder', requireAuth, async (req: AuthRequest, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: String(req.params.id), userId: req.userId! },
      include: { items: true },
    });
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    let cart = await prisma.cart.findUnique({ where: { userId: req.userId! } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId: req.userId! } });
    }

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await prisma.cart.update({
      where: { id: cart.id },
      data: { restaurantId: order.restaurantId, couponCode: null },
    });

    for (const item of order.items) {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          foodItemId: item.foodItemId,
          quantity: item.quantity,
          customizationsJson: item.customizationsJson,
          unitPrice: item.unitPrice,
        },
      });
    }

    res.json({ message: 'Items loaded into cart!', restaurantId: order.restaurantId });
  } catch (err) {
    console.error('Reorder error:', err);
    res.status(500).json({ error: 'Failed to reorder items.' });
  }
});

export default router;
