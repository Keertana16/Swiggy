import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { calculateSingleItemPayable } from '../utils/pricing';
import { getSwiggyMcpStatus } from '../integrations/swiggyMcp';

const router = Router();

router.get('/restaurants', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const vegOnly = req.query.vegOnly === 'true';
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const minRating = req.query.minRating ? Number(req.query.minRating) : null;
    const maxDeliveryTime = req.query.maxDeliveryTime ? Number(req.query.maxDeliveryTime) : null;
    const sortBy = String(req.query.sortBy || 'featured');

    const restaurants = await prisma.restaurant.findMany({
      include: {
        foodItems: true,
        _count: { select: { reviews: true } },
      },
    });

    const favIds = req.userId
      ? new Set(
          (
            await prisma.favourite.findMany({
              where: { userId: req.userId },
              select: { restaurantId: true },
            })
          ).map((f) => f.restaurantId)
        )
      : new Set<string>();

    let filtered = restaurants
      .map((r) => {
        const minItemPrice = r.foodItems.length
          ? Math.min(...r.foodItems.map((f) => f.basePrice))
          : 0;
        const maxItemPrice = r.foodItems.length
          ? Math.max(...r.foodItems.map((f) => f.basePrice))
          : 0;
        const cheapestItem = [...r.foodItems].sort((a, b) => a.basePrice - b.basePrice)[0];
        const minPayablePrice = cheapestItem
          ? calculateSingleItemPayable(cheapestItem, r, 1).totalAmount
          : 0;

        return {
          ...r,
          minItemPrice,
          maxItemPrice,
          minPayablePrice,
          isFavourite: favIds.has(r.id),
          reviewCount: r._count.reviews,
        };
      })
      .filter((r) => {
        if (vegOnly && !r.isVegOnly && !r.foodItems.some((f) => f.isVeg)) return false;
        if (minRating && r.rating < minRating) return false;
        if (maxDeliveryTime && r.deliveryTimeMins > maxDeliveryTime) return false;
        if (category && category !== 'All') {
          const matchesCuisine = r.cuisine.toLowerCase().includes(category.toLowerCase());
          const matchesItemTag = r.foodItems.some(
            (f) => f.cuisineTag.toLowerCase() === category.toLowerCase()
          );
          if (!matchesCuisine && !matchesItemTag) return false;
        }
        if (maxPrice !== null) {
          const hasUnderBudget = r.foodItems.some((f) => f.basePrice <= maxPrice);
          if (!hasUnderBudget) return false;
        }
        if (search) {
          const matchesRest =
            r.name.toLowerCase().includes(search) ||
            r.cuisine.toLowerCase().includes(search) ||
            r.area.toLowerCase().includes(search);
          const matchesFood = r.foodItems.some((f) =>
            f.name.toLowerCase().includes(search) || f.cuisineTag.toLowerCase().includes(search)
          );
          if (!matchesRest && !matchesFood) return false;
        }
        return true;
      });

    if (sortBy === 'rating') {
      filtered.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'deliveryTime') {
      filtered.sort((a, b) => a.deliveryTimeMins - b.deliveryTimeMins);
    } else if (sortBy === 'priceLow') {
      filtered.sort((a, b) => a.minItemPrice - b.minItemPrice);
    } else {
      filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.rating - a.rating);
    }

    res.json({
      restaurants: filtered,
      dataSource: getSwiggyMcpStatus(),
    });
  } catch (err) {
    console.error('Get restaurants error:', err);
    res.status(500).json({ error: 'Failed to load restaurants.' });
  }
});

router.get('/restaurants/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: String(req.params.id) },
      include: {
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: {
            foodItems: {
              orderBy: { basePrice: 'asc' },
            },
          },
        },
        reviews: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }

    const coupons = await prisma.coupon.findMany({ where: { isActive: true } });
    const isFavourite = req.userId
      ? Boolean(
          await prisma.favourite.findUnique({
            where: {
              userId_restaurantId: { userId: req.userId, restaurantId: restaurant.id },
            },
          })
        )
      : false;

    // Enrich food items with single-item actual payable price intelligence
    const categoriesWithPayable = restaurant.categories.map((cat) => ({
      ...cat,
      foodItems: cat.foodItems.map((item) => {
        const payable = calculateSingleItemPayable(item, restaurant, 1);
        return {
          ...item,
          actualPayable: payable.totalAmount,
          billBreakdown: payable,
        };
      }),
    }));

    res.json({
      restaurant: {
        ...restaurant,
        categories: categoriesWithPayable,
        isFavourite,
      },
      coupons,
      dataSource: getSwiggyMcpStatus(),
    });
  } catch (err) {
    console.error('Get restaurant details error:', err);
    res.status(500).json({ error: 'Failed to load restaurant details.' });
  }
});

router.get('/restaurants/:id/menu', async (req, res) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: String(req.params.id) },
      include: {
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: { foodItems: true },
        },
      },
    });
    if (!restaurant) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }
    res.json({ categories: restaurant.categories });
  } catch (err) {
    console.error('Get menu error:', err);
    res.status(500).json({ error: 'Failed to fetch menu.' });
  }
});

router.post('/restaurants/:id/favourite', requireAuth, async (req: AuthRequest, res) => {
  try {
    const restaurantId = String(req.params.id);
    const existing = await prisma.favourite.findUnique({
      where: { userId_restaurantId: { userId: req.userId!, restaurantId } },
    });

    if (existing) {
      await prisma.favourite.delete({ where: { id: existing.id } });
      res.json({ isFavourite: false });
      return;
    }

    await prisma.favourite.create({
      data: { userId: req.userId!, restaurantId },
    });
    res.json({ isFavourite: true });
  } catch (err) {
    console.error('Toggle favourite error:', err);
    res.status(500).json({ error: 'Failed to update favourite.' });
  }
});

router.get('/favourites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const favs = await prisma.favourite.findMany({
      where: { userId: req.userId! },
      include: { restaurant: true },
    });
    res.json({ favourites: favs.map((f) => f.restaurant) });
  } catch (err) {
    console.error('Get favourites error:', err);
    res.status(500).json({ error: 'Failed to load favourites.' });
  }
});

router.post('/restaurants/:id/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rating = Math.min(5, Math.max(1, Number(req.body?.rating || 5)));
    const comment = String(req.body?.comment || '').trim();
    if (!comment) {
      res.status(400).json({ error: 'Please write a short review comment.' });
      return;
    }

    const review = await prisma.review.create({
      data: {
        userId: req.userId!,
        restaurantId: String(req.params.id),
        rating,
        comment,
      },
      include: { user: { select: { name: true } } },
    });
    res.status(201).json({ review });
  } catch (err) {
    console.error('Create review error:', err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

router.get('/foods', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const vegOnly = req.query.vegOnly === 'true';
    const nonVegOnly = req.query.nonVegOnly === 'true';
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const maxPayable = req.query.maxPayable ? Number(req.query.maxPayable) : null;
    const minRating = req.query.minRating ? Number(req.query.minRating) : null;
    const maxDeliveryTime = req.query.maxDeliveryTime ? Number(req.query.maxDeliveryTime) : null;
    const sortBy = String(req.query.sortBy || 'popular');

    const foods = await prisma.foodItem.findMany({
      include: { restaurant: true },
    });

    let enriched = foods
      .map((item) => {
        const payable = calculateSingleItemPayable(item, item.restaurant, 1);
        return {
          ...item,
          actualPayable: payable.totalAmount,
          billBreakdown: payable,
        };
      })
      .filter((item) => {
        if (vegOnly && !item.isVeg) return false;
        if (nonVegOnly && item.isVeg) return false;
        if (maxPrice !== null && item.basePrice > maxPrice) return false;
        if (maxPayable !== null && item.actualPayable > maxPayable) return false;
        if (minRating !== null && item.restaurant.rating < minRating) return false;
        if (maxDeliveryTime !== null && item.restaurant.deliveryTimeMins > maxDeliveryTime) return false;
        if (category && category !== 'All') {
          const catMatch =
            item.cuisineTag.toLowerCase().includes(category.toLowerCase()) ||
            item.restaurant.cuisine.toLowerCase().includes(category.toLowerCase());
          if (!catMatch) return false;
        }
        if (search) {
          const textMatch =
            item.name.toLowerCase().includes(search) ||
            item.description.toLowerCase().includes(search) ||
            item.cuisineTag.toLowerCase().includes(search) ||
            item.restaurant.name.toLowerCase().includes(search);
          if (!textMatch) return false;
        }
        return true;
      });

    if (sortBy === 'priceLow') {
      enriched.sort((a, b) => a.basePrice - b.basePrice);
    } else if (sortBy === 'payableLow') {
      enriched.sort((a, b) => a.actualPayable - b.actualPayable);
    } else if (sortBy === 'rating') {
      enriched.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'deliveryTime') {
      enriched.sort((a, b) => a.restaurant.deliveryTimeMins - b.restaurant.deliveryTimeMins);
    } else {
      enriched.sort((a, b) => Number(b.isPopular) - Number(a.isPopular) || b.rating - a.rating);
    }

    res.json({ foods: enriched });
  } catch (err) {
    console.error('Get foods error:', err);
    res.status(500).json({ error: 'Failed to load food items.' });
  }
});

router.get('/foods/:id', async (req, res) => {
  try {
    const item = await prisma.foodItem.findUnique({
      where: { id: String(req.params.id) },
      include: { restaurant: true },
    });
    if (!item) {
      res.status(404).json({ error: 'Food item not found.' });
      return;
    }
    const payable = calculateSingleItemPayable(item, item.restaurant, 1);
    res.json({
      food: {
        ...item,
        actualPayable: payable.totalAmount,
        billBreakdown: payable,
      },
    });
  } catch (err) {
    console.error('Get food error:', err);
    res.status(500).json({ error: 'Failed to load food item.' });
  }
});

export default router;
