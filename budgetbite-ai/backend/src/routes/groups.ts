import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { calculateBillBreakdown, inferMealTypeByTime } from '../utils/pricing';

const router = Router();

const AVATAR_COLORS = ['#FC8019', '#16A34A', '#2563EB', '#9333EA', '#E11D48', '#0D9488'];

async function formatGroupDetail(groupId: string) {
  const group = await prisma.groupMeal.findUnique({
    where: { id: groupId },
    include: {
      restaurant: true,
      members: { orderBy: { joinedAt: 'asc' } },
      items: {
        include: {
          foodItem: { include: { restaurant: true } },
          member: true,
        },
      },
    },
  });

  if (!group) return null;

  // Determine active restaurant fees (from group.restaurant or first item's restaurant)
  const feeSource =
    group.restaurant ||
    group.items[0]?.foodItem.restaurant || {
      deliveryFee: 20,
      platformFee: 5,
      packagingFee: 5,
    };

  const bill = calculateBillBreakdown(
    group.items.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
    feeSource,
    null
  );

  const sharedFeesTotal = bill.deliveryFee + bill.platformFee + bill.packagingFee + bill.taxes;
  const activeMembersCount = Math.max(
    1,
    group.members.filter((m) => group.items.some((i) => i.memberId === m.id)).length ||
      group.members.length
  );
  const perActiveMemberFeeShare =
    group.items.length > 0 ? Math.round(sharedFeesTotal / activeMembersCount) : 0;

  const memberBreakdown = group.members.map((member) => {
    const memberItems = group.items.filter((i) => i.memberId === member.id);
    const foodTotal = Math.round(
      memberItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
    );
    const feeShare = memberItems.length > 0 ? perActiveMemberFeeShare : 0;
    const individualPayable = foodTotal + feeShare;
    const exceedsIndividual = individualPayable > member.individualBudget;

    return {
      ...member,
      items: memberItems.map((i) => ({
        id: i.id,
        foodItemId: i.foodItemId,
        name: i.foodItem.name,
        imageUrl: i.foodItem.imageUrl,
        isVeg: i.foodItem.isVeg,
        restaurantName: i.foodItem.restaurant.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        lineTotal: Math.round(i.unitPrice * i.quantity),
      })),
      foodTotal,
      feeShare,
      individualPayable,
      remainingIndividualBudget: Math.round(member.individualBudget - individualPayable),
      exceedsIndividual,
    };
  });

  const remainingGroupBudget = Math.round(group.totalBudget - bill.totalAmount);
  const exceedsGroupBudget = bill.totalAmount > group.totalBudget;

  return {
    group: {
      id: group.id,
      code: group.code,
      name: group.name,
      hostUserId: group.hostUserId,
      restaurantId: group.restaurantId,
      restaurant: group.restaurant,
      totalBudget: group.totalBudget,
      individualLimit: group.individualLimit,
      status: group.status,
      createdAt: group.createdAt,
    },
    members: memberBreakdown,
    bill,
    sharedFeesTotal,
    perActiveMemberFeeShare,
    remainingGroupBudget,
    exceedsGroupBudget,
    warningMessage: exceedsGroupBudget
      ? `Group cart (₹${bill.totalAmount} payable) exceeds the ₹${group.totalBudget} group budget by ₹${Math.abs(remainingGroupBudget)}.`
      : null,
  };
}

router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const groups = await prisma.groupMeal.findMany({
      where: {
        OR: [
          { hostUserId: req.userId! },
          { members: { some: { userId: req.userId! } } },
        ],
      },
      include: {
        members: true,
        items: true,
        restaurant: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ groups });
  } catch (err) {
    console.error('List groups error:', err);
    res.status(500).json({ error: 'Failed to load group meals.' });
  }
});

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const name = String(req.body?.name || 'Hostel Group Meal').trim();
    const totalBudget = Math.max(100, Number(req.body?.totalBudget || 500));
    const individualLimit = Math.max(40, Number(req.body?.individualLimit || 125));
    const restaurantId = req.body?.restaurantId ? String(req.body.restaurantId) : null;

    const user = await prisma.user.findUnique({ where: { id: req.userId! } });
    const code = `HOSTEL-${Math.floor(100 + Math.random() * 900)}`;

    const group = await prisma.groupMeal.create({
      data: {
        code,
        name,
        hostUserId: req.userId!,
        restaurantId,
        totalBudget,
        individualLimit,
        members: {
          create: {
            userId: req.userId!,
            name: `${user?.name || 'You'} (Host)`,
            avatarColor: AVATAR_COLORS[0],
            individualBudget: individualLimit,
            isHost: true,
          },
        },
      },
    });

    const detail = await formatGroupDetail(group.id);
    res.status(201).json(detail);
  } catch (err) {
    console.error('Create group error:', err);
    res.status(500).json({ error: 'Failed to create group meal.' });
  }
});

router.post('/join', requireAuth, async (req: AuthRequest, res) => {
  try {
    const code = String(req.body?.code || '').toUpperCase().trim();
    const memberName = String(req.body?.name || '').trim();

    const group = await prisma.groupMeal.findUnique({
      where: { code },
      include: { members: true },
    });

    if (!group) {
      res.status(404).json({ error: `No group found with code "${code}".` });
      return;
    }

    const existingMember = group.members.find((m) => m.userId === req.userId);
    if (!existingMember) {
      const user = await prisma.user.findUnique({ where: { id: req.userId! } });
      await prisma.groupMember.create({
        data: {
          groupMealId: group.id,
          userId: req.userId!,
          name: memberName || user?.name || 'Hostel Friend',
          avatarColor: AVATAR_COLORS[group.members.length % AVATAR_COLORS.length],
          individualBudget: group.individualLimit,
          isHost: false,
        },
      });
    }

    const detail = await formatGroupDetail(group.id);
    res.json(detail);
  } catch (err) {
    console.error('Join group error:', err);
    res.status(500).json({ error: 'Failed to join group meal.' });
  }
});

router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const detail = await formatGroupDetail(String(req.params.id));
    if (!detail) {
      res.status(404).json({ error: 'Group meal not found.' });
      return;
    }
    res.json(detail);
  } catch (err) {
    console.error('Get group detail error:', err);
    res.status(500).json({ error: 'Failed to load group details.' });
  }
});

router.post('/:id/members', requireAuth, async (req: AuthRequest, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Participant name is required.' });
      return;
    }

    const groupId = String(req.params.id);
    const group = await prisma.groupMeal.findUnique({
      where: { id: groupId },
      include: { members: true },
    });
    if (!group) {
      res.status(404).json({ error: 'Group meal not found.' });
      return;
    }

    const individualBudget = Number(req.body?.individualBudget || group.individualLimit);
    await prisma.groupMember.create({
      data: {
        groupMealId: group.id,
        name,
        avatarColor: AVATAR_COLORS[group.members.length % AVATAR_COLORS.length],
        individualBudget,
        isHost: false,
      },
    });

    const detail = await formatGroupDetail(group.id);
    res.status(201).json(detail);
  } catch (err) {
    console.error('Add group member error:', err);
    res.status(500).json({ error: 'Failed to add participant.' });
  }
});

router.post('/:id/items', requireAuth, async (req: AuthRequest, res) => {
  try {
    const groupId = String(req.params.id);
    const memberId = String(req.body?.memberId || '');
    const foodItemId = String(req.body?.foodItemId || '');
    const quantity = Math.max(1, Number(req.body?.quantity || 1));

    const [group, member, foodItem] = await Promise.all([
      prisma.groupMeal.findUnique({ where: { id: groupId } }),
      prisma.groupMember.findFirst({ where: { id: memberId, groupMealId: groupId } }),
      prisma.foodItem.findUnique({ where: { id: foodItemId }, include: { restaurant: true } }),
    ]);

    if (!group || !member || !foodItem) {
      res.status(404).json({ error: 'Group, participant, or food item not found.' });
      return;
    }

    if (!group.restaurantId) {
      await prisma.groupMeal.update({
        where: { id: group.id },
        data: { restaurantId: foodItem.restaurantId },
      });
    }

    await prisma.groupCartItem.create({
      data: {
        groupMealId: group.id,
        memberId: member.id,
        foodItemId: foodItem.id,
        quantity,
        unitPrice: foodItem.basePrice,
      },
    });

    const detail = await formatGroupDetail(group.id);
    res.status(201).json(detail);
  } catch (err) {
    console.error('Add group item error:', err);
    res.status(500).json({ error: 'Failed to add item to group cart.' });
  }
});

router.delete('/:id/items/:itemId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const groupId = String(req.params.id);
    await prisma.groupCartItem.deleteMany({
      where: { id: String(req.params.itemId), groupMealId: groupId },
    });
    const detail = await formatGroupDetail(groupId);
    res.json(detail);
  } catch (err) {
    console.error('Delete group item error:', err);
    res.status(500).json({ error: 'Failed to remove item from group cart.' });
  }
});

router.post('/:id/checkout', requireAuth, async (req: AuthRequest, res) => {
  try {
    const groupId = String(req.params.id);
    const detail = await formatGroupDetail(groupId);
    if (!detail || detail.bill.itemsSubtotal === 0) {
      res.status(400).json({ error: 'Group cart is empty.' });
      return;
    }

    const groupRecord = await prisma.groupMeal.findUnique({
      where: { id: groupId },
      include: { items: { include: { foodItem: true } } },
    });
    if (!groupRecord) {
      res.status(404).json({ error: 'Group not found.' });
      return;
    }

    const restId =
      groupRecord.restaurantId || groupRecord.items[0]?.foodItem.restaurantId;
    const restaurant = await prisma.restaurant.findUnique({ where: { id: restId } });
    if (!restaurant) {
      res.status(400).json({ error: 'Restaurant not found for group order.' });
      return;
    }

    // Host's individual share is recorded to host's budget transaction; full simulated group order created
    const hostMember = detail.members.find((m) => m.isHost) || detail.members[0];
    const hostShare = hostMember ? hostMember.individualPayable : detail.bill.totalAmount;

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber: `BB-GRP-${Date.now().toString().slice(-5)}`,
          userId: req.userId!,
          restaurantId: restaurant.id,
          addressSnapshot: `Group Delivery — ${groupRecord.name}`,
          status: 'ORDER_PLACED',
          mealType: inferMealTypeByTime(),
          itemsSubtotal: detail.bill.itemsSubtotal,
          deliveryFee: detail.bill.deliveryFee,
          platformFee: detail.bill.platformFee,
          packagingFee: detail.bill.packagingFee,
          taxes: detail.bill.taxes,
          discount: detail.bill.discount,
          totalAmount: detail.bill.totalAmount,
          paymentMethod: 'GROUP_UPI_SPLIT_SIMULATED',
          paymentStatus: 'SIMULATED_PAID',
          isSimulated: true,
          estimatedMins: restaurant.deliveryTimeMins,
          items: {
            create: groupRecord.items.map((item) => ({
              foodItemId: item.foodItemId,
              nameSnapshot: item.foodItem.name,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              lineTotal: Math.round(item.unitPrice * item.quantity),
            })),
          },
        },
        include: { restaurant: true, items: true },
      });

      await tx.budgetTransaction.create({
        data: {
          userId: req.userId!,
          orderId: created.id,
          amount: hostShare,
          mealType: inferMealTypeByTime(),
          category: 'Group Meal Split',
          description: `Your share in "${groupRecord.name}" (Total ₹${detail.bill.totalAmount})`,
          isVeg: groupRecord.items.every((i) => i.foodItem.isVeg),
        },
      });

      await tx.groupMeal.update({
        where: { id: groupRecord.id },
        data: { status: 'ORDERED' },
      });

      return created;
    });

    res.status(201).json({ order, hostShare });
  } catch (err) {
    console.error('Group checkout error:', err);
    res.status(500).json({ error: 'Failed to place group order.' });
  }
});

export default router;
