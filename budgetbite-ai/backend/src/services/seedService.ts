import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';

const RESTAURANTS_DATA = [
  {
    name: 'Chennai Tiffin House',
    slug: 'chennai-tiffin-house',
    cuisine: 'South Indian, Beverages',
    description: 'Homestyle tiffin favourites near the Main Gate — fast, steaming hot & pocket-friendly.',
    imageUrl: '/images/food-idli.jpg',
    rating: 4.5,
    deliveryTimeMins: 18,
    deliveryFee: 15,
    platformFee: 5,
    packagingFee: 5,
    isVegOnly: true,
    area: 'Main Campus Gate',
    minOrder: 25,
    promoText: 'STUDENT10 • ₹10 OFF above ₹60',
    isFeatured: true,
    categories: [
      {
        name: 'Morning Tiffin',
        sortOrder: 1,
        items: [
          {
            name: 'Idli (2 pcs)',
            description: 'Soft steamed rice cakes served with fresh sambar and two chutneys.',
            imageUrl: '/images/food-idli.jpg',
            basePrice: 25,
            isVeg: true,
            mealSlot: 'BREAKFAST',
            cuisineTag: 'South Indian',
            allergens: '[]',
            calories: 210,
            prepTimeMins: 10,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Add-ons', type: 'checkbox', options: [{ label: 'Extra Vada', price: 15 }, { label: 'Ghee Podi Topping', price: 10 }] },
            ]),
          },
          {
            name: 'Pongal',
            description: 'Comforting pepper-cumin ven pongal drizzled with ghee & cashews.',
            imageUrl: '/images/food-pongal.jpg',
            basePrice: 35,
            isVeg: true,
            mealSlot: 'BREAKFAST',
            cuisineTag: 'South Indian',
            allergens: '["Dairy", "Nuts"]',
            calories: 320,
            prepTimeMins: 12,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Extras', type: 'checkbox', options: [{ label: 'Medu Vada (1 pc)', price: 15 }] },
            ]),
          },
          {
            name: 'Masala Dosa',
            description: 'Crispy golden crepe stuffed with spiced potato masala, sambar & coconut chutney.',
            imageUrl: '/images/food-dosa.jpg',
            basePrice: 45,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'South Indian',
            allergens: '[]',
            calories: 380,
            prepTimeMins: 15,
            rating: 4.7,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Roast Style', type: 'radio', options: [{ label: 'Classic Crisp', price: 0 }, { label: 'Ghee Roast', price: 12 }] },
            ]),
          },
        ],
      },
      {
        name: 'Hot Beverages',
        sortOrder: 2,
        items: [
          {
            name: 'Madras Filter Coffee',
            description: 'Strong frothy degree filter coffee in a spill-proof student flask.',
            imageUrl: '/images/food-tea.jpg',
            basePrice: 22,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Beverages',
            allergens: '["Dairy"]',
            calories: 110,
            prepTimeMins: 8,
            rating: 4.7,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
  {
    name: 'Coimbatore Meals Corner',
    slug: 'coimbatore-meals-corner',
    cuisine: 'South Indian, North Indian',
    description: 'Wholesome mess-beating lunch meals and comforting rice bowls for hungry students.',
    imageUrl: '/images/food-meals.jpg',
    rating: 4.4,
    deliveryTimeMins: 22,
    deliveryFee: 18,
    platformFee: 5,
    packagingFee: 5,
    isVegOnly: false,
    area: 'Engineering Block Road',
    minOrder: 35,
    promoText: 'Student Lunch Special • Mini Meals ₹65',
    isFeatured: true,
    categories: [
      {
        name: 'Student Meals',
        sortOrder: 1,
        items: [
          {
            name: 'Mini Meals',
            description: 'Steamed rice, sambar, rasam, poriyal, kootu, curd & crispy appalam.',
            imageUrl: '/images/food-meals.jpg',
            basePrice: 65,
            isVeg: true,
            mealSlot: 'LUNCH',
            cuisineTag: 'South Indian',
            allergens: '["Dairy"]',
            calories: 560,
            prepTimeMins: 15,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Meal Add-on', type: 'checkbox', options: [{ label: 'Boiled Egg', price: 15 }, { label: 'Extra Chapati', price: 15 }] },
            ]),
          },
          {
            name: 'Curd Rice & Pickle',
            description: 'Tempered creamy curd rice with pomegranate and mango pickle.',
            imageUrl: '/images/food-pongal.jpg',
            basePrice: 45,
            isVeg: true,
            mealSlot: 'LUNCH',
            cuisineTag: 'South Indian',
            allergens: '["Dairy"]',
            calories: 360,
            prepTimeMins: 10,
            rating: 4.3,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Chapati Kurma (2 pcs)',
            description: 'Two soft whole-wheat chapatis with rich vegetable kurma.',
            imageUrl: '/images/food-parotta.jpg',
            basePrice: 50,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'North Indian',
            allergens: '["Gluten"]',
            calories: 390,
            prepTimeMins: 15,
            rating: 4.4,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Extra Piece', type: 'checkbox', options: [{ label: '1 Extra Chapati', price: 15 }] },
            ]),
          },
          {
            name: 'Egg Curry Rice Bowl',
            description: 'Two masala eggs simmered in spicy South Indian gravy over steamed rice.',
            imageUrl: '/images/food-meals.jpg',
            basePrice: 85,
            isVeg: false,
            mealSlot: 'LUNCH',
            cuisineTag: 'South Indian',
            allergens: '["Egg"]',
            calories: 590,
            prepTimeMins: 18,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
  {
    name: 'Campus Biryani Hub',
    slug: 'campus-biryani-hub',
    cuisine: 'Biryani, North Indian, Desserts',
    description: 'Slow-cooked dum biryanis and North Indian curries sized for student appetites.',
    imageUrl: '/images/food-biryani.jpg',
    rating: 4.6,
    deliveryTimeMins: 28,
    deliveryFee: 20,
    platformFee: 5,
    packagingFee: 8,
    isVegOnly: false,
    area: 'Hostel Avenue',
    minOrder: 60,
    promoText: 'HOSTEL25 • ₹25 OFF above ₹130',
    isFeatured: true,
    categories: [
      {
        name: 'Signature Biryanis',
        sortOrder: 1,
        items: [
          {
            name: 'Chicken Biryani',
            description: 'Aromatic basmati rice layered with tender spiced chicken, raita & salna.',
            imageUrl: '/images/food-biryani.jpg',
            basePrice: 110,
            isVeg: false,
            mealSlot: 'LUNCH',
            cuisineTag: 'Biryani',
            allergens: '["Dairy"]',
            calories: 680,
            prepTimeMins: 20,
            rating: 4.8,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Portion', type: 'radio', options: [{ label: 'Student Single', price: 0 }, { label: 'Jumbo Pack', price: 45 }] },
              { title: 'Add-ons', type: 'checkbox', options: [{ label: 'Extra Boiled Egg', price: 15 }, { label: 'Extra Raita', price: 10 }] },
            ]),
          },
          {
            name: 'Egg Biryani',
            description: 'Flavourful dum biryani topped with 2 spiced roasted eggs & onion raita.',
            imageUrl: '/images/food-biryani.jpg',
            basePrice: 88,
            isVeg: false,
            mealSlot: 'DINNER',
            cuisineTag: 'Biryani',
            allergens: '["Egg", "Dairy"]',
            calories: 580,
            prepTimeMins: 18,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Veg Dum Biryani',
            description: 'Fragrant vegetable and paneer dum biryani served with cooling raita.',
            imageUrl: '/images/food-biryani.jpg',
            basePrice: 80,
            isVeg: true,
            mealSlot: 'LUNCH',
            cuisineTag: 'Biryani',
            allergens: '["Dairy"]',
            calories: 510,
            prepTimeMins: 18,
            rating: 4.4,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
      {
        name: 'North Indian & Sweets',
        sortOrder: 2,
        items: [
          {
            name: 'Paneer Butter Masala & 2 Rotis',
            description: 'Creamy tomato-butter paneer gravy paired with two soft tandoori rotis.',
            imageUrl: '/images/food-paneer.jpg',
            basePrice: 115,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'North Indian',
            allergens: '["Dairy", "Gluten", "Nuts"]',
            calories: 610,
            prepTimeMins: 20,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Warm Gulab Jamun (2 pcs)',
            description: 'Melt-in-mouth cardamom sugar-syrup khoya dumplings.',
            imageUrl: '/images/food-dessert.jpg',
            basePrice: 35,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Desserts',
            allergens: '["Dairy", "Gluten"]',
            calories: 260,
            prepTimeMins: 10,
            rating: 4.7,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
  {
    name: 'Fresh Bowl Kitchen',
    slug: 'fresh-bowl-kitchen',
    cuisine: 'Healthy Food, Beverages',
    description: 'High-protein budget bowls, fresh salads, and cold-pressed campus refreshers.',
    imageUrl: '/images/food-bowl.jpg',
    rating: 4.4,
    deliveryTimeMins: 20,
    deliveryFee: 15,
    platformFee: 5,
    packagingFee: 6,
    isVegOnly: false,
    area: 'Sports Complex Lane',
    minOrder: 25,
    promoText: 'Zero Guilt • Healthy Meals from ₹25',
    isFeatured: true,
    categories: [
      {
        name: 'Power Bowls',
        sortOrder: 1,
        items: [
          {
            name: 'Protein Paneer Bowl',
            description: 'Grilled herb paneer over brown rice, roasted corn, beans & mint dressing.',
            imageUrl: '/images/food-bowl.jpg',
            basePrice: 95,
            isVeg: true,
            mealSlot: 'LUNCH',
            cuisineTag: 'Healthy Food',
            allergens: '["Dairy"]',
            calories: 470,
            prepTimeMins: 16,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Base', type: 'radio', options: [{ label: 'Brown Rice', price: 0 }, { label: 'Quinoa Upgrade', price: 20 }] },
            ]),
          },
          {
            name: 'Sprouts & Veggie Fitness Salad',
            description: 'Moong sprouts, cucumber, tomatoes, peanuts & tangy lemon-chaat dressing.',
            imageUrl: '/images/food-bowl.jpg',
            basePrice: 55,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Healthy Food',
            allergens: '["Peanuts"]',
            calories: 260,
            prepTimeMins: 10,
            rating: 4.3,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Grilled Chicken Protein Bowl',
            description: 'Pepper-grilled chicken breast, sauteed greens & herbed rice.',
            imageUrl: '/images/food-bowl.jpg',
            basePrice: 120,
            isVeg: false,
            mealSlot: 'DINNER',
            cuisineTag: 'Healthy Food',
            allergens: '[]',
            calories: 510,
            prepTimeMins: 18,
            rating: 4.7,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
      {
        name: 'Fresh Juices',
        sortOrder: 2,
        items: [
          {
            name: 'Lemon Juice',
            description: 'Chilled fresh-squeezed lime refresher with mint and pinch of black salt.',
            imageUrl: '/images/food-juice.jpg',
            basePrice: 25,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Beverages',
            allergens: '[]',
            calories: 65,
            prepTimeMins: 6,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Sweetness', type: 'radio', options: [{ label: 'Sweet & Salt', price: 0 }, { label: 'No Sugar', price: 0 }] },
            ]),
          },
          {
            name: 'Banana Peanut Protein Shake',
            description: 'Thick blended banana, roasted peanut butter & chilled milk.',
            imageUrl: '/images/food-juice.jpg',
            basePrice: 50,
            isVeg: true,
            mealSlot: 'BREAKFAST',
            cuisineTag: 'Beverages',
            allergens: '["Dairy", "Peanuts"]',
            calories: 310,
            prepTimeMins: 8,
            rating: 4.6,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
  {
    name: 'South Spice Restaurant',
    slug: 'south-spice-restaurant',
    cuisine: 'Chinese, South Indian',
    description: 'Late-evening Indo-Chinese woks, fried rice, noodles & flaky parotta specials.',
    imageUrl: '/images/food-fried-rice.jpg',
    rating: 4.2,
    deliveryTimeMins: 24,
    deliveryFee: 18,
    platformFee: 5,
    packagingFee: 5,
    isVegOnly: false,
    area: 'East Hostel Market',
    minOrder: 40,
    promoText: 'MESSOFF15 • 15% OFF above ₹99',
    isFeatured: false,
    categories: [
      {
        name: 'Wok & Rice',
        sortOrder: 1,
        items: [
          {
            name: 'Veg Fried Rice',
            description: 'Smoky wok-tossed basmati rice with crunchy veggies, soy & spring onions.',
            imageUrl: '/images/food-fried-rice.jpg',
            basePrice: 60,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'Chinese',
            allergens: '["Soy"]',
            calories: 440,
            prepTimeMins: 14,
            rating: 4.4,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Spice Level', type: 'radio', options: [{ label: 'Medium', price: 0 }, { label: 'Schezwan Spicy', price: 10 }] },
            ]),
          },
          {
            name: 'Veg Hakka Noodles',
            description: 'Street-style stir-fried noodles tossed with cabbage, peppers & garlic.',
            imageUrl: '/images/food-noodles.jpg',
            basePrice: 65,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'Chinese',
            allergens: '["Gluten", "Soy"]',
            calories: 460,
            prepTimeMins: 15,
            rating: 4.3,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Chicken Fried Rice',
            description: 'High-heat wok fried rice loaded with tender chicken strips & scrambled egg.',
            imageUrl: '/images/food-fried-rice.jpg',
            basePrice: 95,
            isVeg: false,
            mealSlot: 'DINNER',
            cuisineTag: 'Chinese',
            allergens: '["Egg", "Soy"]',
            calories: 590,
            prepTimeMins: 16,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Chilli Parotta',
            description: 'Shredded flaky Malabar parotta tossed in spicy onion-capsicum masala.',
            imageUrl: '/images/food-parotta.jpg',
            basePrice: 65,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'South Indian',
            allergens: '["Gluten"]',
            calories: 520,
            prepTimeMins: 15,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
  {
    name: 'Hostel Snack Point',
    slug: 'hostel-snack-point',
    cuisine: 'Snacks, Burgers, Beverages',
    description: 'Ultra-budget evening munchies, grilled sandwiches, wraps & chai right outside Hostel C.',
    imageUrl: '/images/food-sandwich.jpg',
    rating: 4.3,
    deliveryTimeMins: 15,
    deliveryFee: 12,
    platformFee: 4,
    packagingFee: 4,
    isVegOnly: false,
    area: 'Hostel Block C Gate',
    minOrder: 20,
    promoText: 'Fastest 15-min Hostel Delivery!',
    isFeatured: true,
    categories: [
      {
        name: 'Sandwiches & Wraps',
        sortOrder: 1,
        items: [
          {
            name: 'Sandwich',
            description: 'Toasted Bombay masala veg sandwich with mint chutney and melted cheese slice.',
            imageUrl: '/images/food-sandwich.jpg',
            basePrice: 40,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Snacks',
            allergens: '["Gluten", "Dairy"]',
            calories: 290,
            prepTimeMins: 10,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Add-ons', type: 'checkbox', options: [{ label: 'Double Cheese', price: 15 }] },
            ]),
          },
          {
            name: 'Veg Wrap',
            description: 'Crispy aloo-tikki & crunchy slaw rolled in a warm tortilla with chipotle mayo.',
            imageUrl: '/images/food-wrap.jpg',
            basePrice: 50,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Snacks',
            allergens: '["Gluten", "Dairy"]',
            calories: 340,
            prepTimeMins: 12,
            rating: 4.4,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Punjabi Samosa Duo (2 pcs)',
            description: 'Crispy golden samosas stuffed with spiced potato-pea filling & tamarind dip.',
            imageUrl: '/images/food-samosa.jpg',
            basePrice: 25,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Snacks',
            allergens: '["Gluten"]',
            calories: 270,
            prepTimeMins: 8,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
      {
        name: 'Burgers & Chai',
        sortOrder: 2,
        items: [
          {
            name: 'Campus Aloo Crunch Burger',
            description: 'Crispy herb potato patty, lettuce, onion & tangy burger sauce in toasted bun.',
            imageUrl: '/images/food-burger.jpg',
            basePrice: 55,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Burgers',
            allergens: '["Gluten", "Dairy"]',
            calories: 380,
            prepTimeMins: 12,
            rating: 4.3,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Extras', type: 'checkbox', options: [{ label: 'Cheese Slice', price: 12 }] },
            ]),
          },
          {
            name: 'Crispy Chicken Burger',
            description: 'Juicy fried chicken fillet with jalapeno mayo and crisp iceberg lettuce.',
            imageUrl: '/images/food-burger.jpg',
            basePrice: 79,
            isVeg: false,
            mealSlot: 'DINNER',
            cuisineTag: 'Burgers',
            allergens: '["Gluten", "Dairy"]',
            calories: 490,
            prepTimeMins: 14,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Ginger Masala Chai',
            description: 'Freshly brewed Assam tea with crushed ginger and cardamom.',
            imageUrl: '/images/food-tea.jpg',
            basePrice: 18,
            isVeg: true,
            mealSlot: 'BREAKFAST',
            cuisineTag: 'Beverages',
            allergens: '["Dairy"]',
            calories: 90,
            prepTimeMins: 7,
            rating: 4.7,
            isPopular: false,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
  {
    name: 'Pizza Junction',
    slug: 'pizza-junction',
    cuisine: 'Pizza, Desserts',
    description: 'Freshly baked personal & group-shareable pizzas for exam nights and hostel parties.',
    imageUrl: '/images/food-pizza.jpg',
    rating: 4.3,
    deliveryTimeMins: 26,
    deliveryFee: 20,
    platformFee: 5,
    packagingFee: 8,
    isVegOnly: false,
    area: 'College Square Mall',
    minOrder: 50,
    promoText: 'Best for Group Orders • FREEDEL above ₹80',
    isFeatured: false,
    categories: [
      {
        name: 'Student Pizzas',
        sortOrder: 1,
        items: [
          {
            name: 'Classic Margherita (7-inch)',
            description: 'Hand-stretched crust topped with tangy basil marinara & 100% mozzarella.',
            imageUrl: '/images/food-pizza.jpg',
            basePrice: 85,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'Pizza',
            allergens: '["Gluten", "Dairy"]',
            calories: 520,
            prepTimeMins: 18,
            rating: 4.4,
            isPopular: true,
            customizationsJson: JSON.stringify([
              { title: 'Toppings', type: 'checkbox', options: [{ label: 'Sweet Corn', price: 15 }, { label: 'Extra Cheese', price: 25 }] },
            ]),
          },
          {
            name: 'Spiced Paneer Tikka Pizza (8-inch)',
            description: 'Smoky tandoori paneer cubes, red onions & capsicum with mozzarella.',
            imageUrl: '/images/food-pizza.jpg',
            basePrice: 125,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'Pizza',
            allergens: '["Gluten", "Dairy"]',
            calories: 640,
            prepTimeMins: 20,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Choco Lava Cupcake',
            description: 'Warm dark chocolate cake with a molten fudge centre.',
            imageUrl: '/images/food-dessert.jpg',
            basePrice: 49,
            isVeg: true,
            mealSlot: 'SNACK',
            cuisineTag: 'Desserts',
            allergens: '["Gluten", "Dairy"]',
            calories: 280,
            prepTimeMins: 10,
            rating: 4.7,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
  {
    name: 'Dosa Express',
    slug: 'dosa-express',
    cuisine: 'South Indian, Snacks',
    description: 'Crispy dosas, uttapams & quick evening combos delivered steaming hot in 16 minutes.',
    imageUrl: '/images/food-dosa.jpg',
    rating: 4.5,
    deliveryTimeMins: 16,
    deliveryFee: 14,
    platformFee: 5,
    packagingFee: 4,
    isVegOnly: true,
    area: 'Library Back Gate',
    minOrder: 30,
    promoText: 'Plain Dosa ₹35 • Express 16m Delivery',
    isFeatured: true,
    categories: [
      {
        name: 'Express Dosas',
        sortOrder: 1,
        items: [
          {
            name: 'Plain Roast Dosa',
            description: 'Paper-thin golden roast dosa served with fresh coconut & tomato chutneys.',
            imageUrl: '/images/food-dosa.jpg',
            basePrice: 35,
            isVeg: true,
            mealSlot: 'BREAKFAST',
            cuisineTag: 'South Indian',
            allergens: '[]',
            calories: 270,
            prepTimeMins: 10,
            rating: 4.5,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Ghee Podi Dosa',
            description: 'Aromatic spiced lentil podi roasted in pure ghee on crispy dosa.',
            imageUrl: '/images/food-dosa.jpg',
            basePrice: 52,
            isVeg: true,
            mealSlot: 'DINNER',
            cuisineTag: 'South Indian',
            allergens: '["Dairy"]',
            calories: 360,
            prepTimeMins: 12,
            rating: 4.7,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
          {
            name: 'Idli-Vada Budget Combo',
            description: '2 soft idlis + 1 crispy medu vada with hot sambar.',
            imageUrl: '/images/food-idli.jpg',
            basePrice: 40,
            isVeg: true,
            mealSlot: 'BREAKFAST',
            cuisineTag: 'South Indian',
            allergens: '[]',
            calories: 330,
            prepTimeMins: 10,
            rating: 4.6,
            isPopular: true,
            customizationsJson: JSON.stringify([]),
          },
        ],
      },
    ],
  },
];

const COUPONS_DATA = [
  {
    code: 'STUDENT10',
    title: 'Student Flat ₹10 Off',
    description: 'Flat ₹10 instant discount on orders above ₹60.',
    discountType: 'FLAT',
    discountValue: 10,
    minOrderAmount: 60,
    maxDiscount: 10,
    isStudentSpecial: true,
    isActive: true,
  },
  {
    code: 'HOSTEL25',
    title: 'Hostel Group ₹25 Off',
    description: 'Flat ₹25 off on orders above ₹130 — ideal for combos & groups.',
    discountType: 'FLAT',
    discountValue: 25,
    minOrderAmount: 130,
    maxDiscount: 25,
    isStudentSpecial: true,
    isActive: true,
  },
  {
    code: 'FREEDEL',
    title: 'Free Campus Delivery',
    description: '100% delivery fee waiver on orders above ₹80.',
    discountType: 'FREE_DELIVERY',
    discountValue: 100,
    minOrderAmount: 80,
    maxDiscount: 30,
    isStudentSpecial: true,
    isActive: true,
  },
  {
    code: 'MESSOFF15',
    title: '15% Off Mess-Break',
    description: 'Get 15% off (up to ₹30) on orders above ₹99.',
    discountType: 'PERCENT',
    discountValue: 15,
    minOrderAmount: 99,
    maxDiscount: 30,
    isStudentSpecial: true,
    isActive: true,
  },
];

export async function ensureCatalogSeeded() {
  const existingCount = await prisma.restaurant.count();
  if (existingCount > 0) return;

  for (const r of RESTAURANTS_DATA) {
    const restaurant = await prisma.restaurant.create({
      data: {
        name: r.name,
        slug: r.slug,
        cuisine: r.cuisine,
        description: r.description,
        imageUrl: r.imageUrl,
        rating: r.rating,
        deliveryTimeMins: r.deliveryTimeMins,
        deliveryFee: r.deliveryFee,
        platformFee: r.platformFee,
        packagingFee: r.packagingFee,
        isVegOnly: r.isVegOnly,
        area: r.area,
        minOrder: r.minOrder,
        promoText: r.promoText,
        isFeatured: r.isFeatured,
      },
    });

    for (const cat of r.categories) {
      const category = await prisma.menuCategory.create({
        data: {
          restaurantId: restaurant.id,
          name: cat.name,
          sortOrder: cat.sortOrder,
        },
      });

      for (const item of cat.items) {
        await prisma.foodItem.create({
          data: {
            restaurantId: restaurant.id,
            categoryId: category.id,
            name: item.name,
            description: item.description,
            imageUrl: item.imageUrl,
            basePrice: item.basePrice,
            isVeg: item.isVeg,
            mealSlot: item.mealSlot,
            cuisineTag: item.cuisineTag,
            allergens: item.allergens,
            calories: item.calories,
            prepTimeMins: item.prepTimeMins,
            rating: item.rating,
            isPopular: item.isPopular,
            customizationsJson: item.customizationsJson,
          },
        });
      }
    }
  }

  for (const c of COUPONS_DATA) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: c,
      create: c,
    });
  }
}

export async function seedDemoUserRecords(userId: string) {
  // Clean existing user transactional data so reset is idempotent
  await prisma.budgetTransaction.deleteMany({ where: { userId } });
  await prisma.order.deleteMany({ where: { userId } });
  await prisma.mealPlan.deleteMany({ where: { userId } });
  await prisma.favourite.deleteMany({ where: { userId } });
  await prisma.review.deleteMany({ where: { userId } });
  await prisma.address.deleteMany({ where: { userId } });
  await prisma.groupMeal.deleteMany({ where: { hostUserId: userId } });

  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (cart) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await prisma.cart.update({
      where: { id: cart.id },
      data: { restaurantId: null, couponCode: null },
    });
  } else {
    await prisma.cart.create({ data: { userId } });
  }

  await prisma.studentProfile.upsert({
    where: { userId },
    update: {
      collegeName: 'National Institute of Technology',
      hostelOrArea: 'Hostel Block B, Room 312',
      foodPreference: 'BOTH',
      allergies: '[]',
      defaultLocation: 'Hostel Block B, Main Campus',
    },
    create: {
      userId,
      collegeName: 'National Institute of Technology',
      hostelOrArea: 'Hostel Block B, Room 312',
      foodPreference: 'BOTH',
      allergies: '[]',
      defaultLocation: 'Hostel Block B, Main Campus',
    },
  });

  await prisma.budget.upsert({
    where: { userId },
    update: {
      dailyLimit: 150,
      breakfastLimit: 30,
      lunchLimit: 60,
      dinnerLimit: 40,
      reserveLimit: 20,
      weeklyLimit: 1050,
      monthlyLimit: 4500,
    },
    create: {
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

  const addr1 = await prisma.address.create({
    data: {
      userId,
      label: 'Hostel Room',
      fullAddress: 'Room 312, Hostel Block B, NIT Campus',
      landmark: 'Near Cycle Stand',
      area: 'Hostel Avenue',
      isDefault: true,
    },
  });

  await prisma.address.createMany({
    data: [
      {
        userId,
        label: 'Central Library',
        fullAddress: 'Main Entrance, Central Library Building',
        landmark: 'Opposite Clock Tower',
        area: 'Academic Zone',
        isDefault: false,
      },
      {
        userId,
        label: 'CS Department',
        fullAddress: 'Ground Floor Lobby, CSE Block',
        landmark: 'Near Seminar Hall',
        area: 'Academic Zone',
        isDefault: false,
      },
    ],
  });

  const restaurants = await prisma.restaurant.findMany({ include: { foodItems: true } });
  const chennai = restaurants.find((r) => r.slug === 'chennai-tiffin-house') || restaurants[0];
  const coimbatore = restaurants.find((r) => r.slug === 'coimbatore-meals-corner') || restaurants[0];
  const biryaniHub = restaurants.find((r) => r.slug === 'campus-biryani-hub') || restaurants[0];
  const snackPoint = restaurants.find((r) => r.slug === 'hostel-snack-point') || restaurants[0];
  const pizzaJunction = restaurants.find((r) => r.slug === 'pizza-junction') || restaurants[0];

  // Favourites
  await prisma.favourite.createMany({
    data: [
      { userId, restaurantId: chennai.id },
      { userId, restaurantId: biryaniHub.id },
      { userId, restaurantId: snackPoint.id },
    ],
  });

  // Reviews
  await prisma.review.createMany({
    data: [
      {
        userId,
        restaurantId: chennai.id,
        rating: 5,
        comment: 'Best ₹25 idli near campus. Still hot when it reaches Block B!',
      },
      {
        userId,
        restaurantId: biryaniHub.id,
        rating: 5,
        comment: 'Chicken biryani with HOSTEL25 is unbeatable value for Sunday lunch.',
      },
    ],
  });

  const now = new Date();
  const daysAgo = (d: number, hour = 13) => {
    const dt = new Date(now);
    dt.setDate(now.getDate() - d);
    dt.setHours(hour, 15, 0, 0);
    return dt;
  };

  // Today's morning order = ₹60 so "Your Budget Today" shows ₹150 budget, ₹60 spent, ₹90 remaining!
  const idliItem = chennai.foodItems.find((f) => f.name.includes('Idli')) || chennai.foodItems[0];
  const pongalItem = chennai.foodItems.find((f) => f.name.includes('Pongal')) || chennai.foodItems[0];
  const todayOrderTime = new Date(now);
  todayOrderTime.setHours(8, 30, 0, 0);

  const todayOrder = await prisma.order.create({
    data: {
      orderNumber: `BB-${now.getFullYear()}104`,
      userId,
      restaurantId: chennai.id,
      addressId: addr1.id,
      addressSnapshot: addr1.fullAddress,
      status: 'DELIVERED',
      mealType: 'BREAKFAST',
      itemsSubtotal: 35,
      deliveryFee: 15,
      platformFee: 5,
      packagingFee: 5,
      taxes: 0,
      discount: 0,
      totalAmount: 60,
      paymentMethod: 'UPI_SIMULATED',
      paymentStatus: 'SIMULATED_PAID',
      isSimulated: true,
      estimatedMins: 18,
      createdAt: todayOrderTime,
      updatedAt: todayOrderTime,
      items: {
        create: [
          {
            foodItemId: pongalItem.id,
            nameSnapshot: pongalItem.name,
            unitPrice: pongalItem.basePrice,
            quantity: 1,
            lineTotal: pongalItem.basePrice,
          },
        ],
      },
    },
  });

  await prisma.budgetTransaction.create({
    data: {
      userId,
      orderId: todayOrder.id,
      amount: 60,
      mealType: 'BREAKFAST',
      category: 'Food Order',
      description: `${pongalItem.name} (${chennai.name})`,
      isVeg: true,
      createdAt: todayOrderTime,
    },
  });

  // Historical orders over last 12 days for rich charts & forecast
  const miniMeals = coimbatore.foodItems.find((f) => f.name.includes('Mini Meals')) || coimbatore.foodItems[0];
  const chickenBiryani = biryaniHub.foodItems.find((f) => f.name.includes('Chicken Biryani')) || biryaniHub.foodItems[0];
  const sandwich = snackPoint.foodItems.find((f) => f.name.includes('Sandwich')) || snackPoint.foodItems[0];

  const historySeed = [
    { days: 1, hour: 13, rest: coimbatore, item: miniMeals, mealType: 'LUNCH', sub: 65, del: 18, plat: 5, pack: 5, tax: 3, disc: 10, total: 86, coupon: 'STUDENT10' },
    { days: 1, hour: 20, rest: chennai, item: idliItem, mealType: 'DINNER', sub: 50, del: 15, plat: 5, pack: 5, tax: 3, disc: 0, total: 78, coupon: null },
    { days: 2, hour: 13, rest: biryaniHub, item: chickenBiryani, mealType: 'LUNCH', sub: 110, del: 20, plat: 5, pack: 8, tax: 6, disc: 20, total: 129, coupon: 'FREEDEL' },
    { days: 3, hour: 17, rest: snackPoint, item: sandwich, mealType: 'SNACK', sub: 40, del: 12, plat: 4, pack: 4, tax: 2, disc: 0, total: 62, coupon: null },
    { days: 4, hour: 13, rest: coimbatore, item: miniMeals, mealType: 'LUNCH', sub: 65, del: 18, plat: 5, pack: 5, tax: 3, disc: 10, total: 86, coupon: 'STUDENT10' },
    { days: 5, hour: 20, rest: snackPoint, item: sandwich, mealType: 'DINNER', sub: 80, del: 12, plat: 4, pack: 4, tax: 4, disc: 10, total: 94, coupon: 'STUDENT10' },
    { days: 7, hour: 13, rest: biryaniHub, item: chickenBiryani, mealType: 'LUNCH', sub: 110, del: 20, plat: 5, pack: 8, tax: 6, disc: 0, total: 149, coupon: null },
    { days: 9, hour: 13, rest: coimbatore, item: miniMeals, mealType: 'LUNCH', sub: 65, del: 18, plat: 5, pack: 5, tax: 3, disc: 0, total: 96, coupon: null },
    { days: 11, hour: 9, rest: chennai, item: idliItem, mealType: 'BREAKFAST', sub: 25, del: 15, plat: 5, pack: 5, tax: 1, disc: 0, total: 51, coupon: null },
  ];

  for (let i = 0; i < historySeed.length; i++) {
    const h = historySeed[i];
    const dt = daysAgo(h.days, h.hour);
    const ord = await prisma.order.create({
      data: {
        orderNumber: `BB-${now.getFullYear()}09${i}`,
        userId,
        restaurantId: h.rest.id,
        addressId: addr1.id,
        addressSnapshot: addr1.fullAddress,
        status: 'DELIVERED',
        mealType: h.mealType,
        itemsSubtotal: h.sub,
        deliveryFee: h.del,
        platformFee: h.plat,
        packagingFee: h.pack,
        taxes: h.tax,
        discount: h.disc,
        totalAmount: h.total,
        couponCode: h.coupon,
        paymentMethod: 'UPI_SIMULATED',
        paymentStatus: 'SIMULATED_PAID',
        isSimulated: true,
        estimatedMins: h.rest.deliveryTimeMins,
        createdAt: dt,
        updatedAt: dt,
        items: {
          create: [
            {
              foodItemId: h.item.id,
              nameSnapshot: h.item.name,
              unitPrice: h.item.basePrice,
              quantity: Math.max(1, Math.round(h.sub / h.item.basePrice)),
              lineTotal: h.sub,
            },
          ],
        },
      },
    });

    await prisma.budgetTransaction.create({
      data: {
        userId,
        orderId: ord.id,
        amount: h.total,
        mealType: h.mealType,
        category: 'Food Order',
        description: `${h.item.name} (${h.rest.name})`,
        isVeg: h.item.isVeg,
        createdAt: dt,
      },
    });
  }

  // Saved Meal Plan for today
  const dosaItem = chennai.foodItems.find((f) => f.name.includes('Dosa')) || chennai.foodItems[0];
  await prisma.mealPlan.create({
    data: {
      userId,
      title: 'Balanced ₹180 Student Day Plan',
      dateStr: now.toISOString().slice(0, 10),
      dailyBudget: 180,
      alreadySpent: 0,
      foodPreference: 'BOTH',
      allergies: '[]',
      numMeals: 4,
      totalPlanned: 170,
      totalPayableEstimate: 245,
      remainingBudget: 10,
      slotsJson: JSON.stringify([
        {
          slot: 'BREAKFAST',
          label: 'Breakfast',
          foodItemId: idliItem.id,
          foodName: idliItem.name,
          imageUrl: idliItem.imageUrl,
          isVeg: true,
          calories: idliItem.calories,
          restaurantId: chennai.id,
          restaurantName: chennai.name,
          deliveryTimeMins: chennai.deliveryTimeMins,
          menuPrice: idliItem.basePrice,
          estimatedFees: 26,
          estimatedPayable: 51,
          reason: 'Light & energizing tiffin under ₹30',
        },
        {
          slot: 'LUNCH',
          label: 'Lunch',
          foodItemId: miniMeals.id,
          foodName: miniMeals.name,
          imageUrl: miniMeals.imageUrl,
          isVeg: true,
          calories: miniMeals.calories,
          restaurantId: coimbatore.id,
          restaurantName: coimbatore.name,
          deliveryTimeMins: coimbatore.deliveryTimeMins,
          menuPrice: miniMeals.basePrice,
          estimatedFees: 31,
          estimatedPayable: 96,
          reason: 'Full wholesome lunch under ₹70',
        },
        {
          slot: 'SNACK',
          label: 'Evening Snack',
          foodItemId: sandwich.id,
          foodName: sandwich.name,
          imageUrl: sandwich.imageUrl,
          isVeg: true,
          calories: sandwich.calories,
          restaurantId: snackPoint.id,
          restaurantName: snackPoint.name,
          deliveryTimeMins: snackPoint.deliveryTimeMins,
          menuPrice: sandwich.basePrice,
          estimatedFees: 22,
          estimatedPayable: 62,
          reason: 'Quick evening bite between classes',
        },
        {
          slot: 'DINNER',
          label: 'Dinner',
          foodItemId: dosaItem.id,
          foodName: dosaItem.name,
          imageUrl: dosaItem.imageUrl,
          isVeg: true,
          calories: dosaItem.calories,
          restaurantId: chennai.id,
          restaurantName: chennai.name,
          deliveryTimeMins: chennai.deliveryTimeMins,
          menuPrice: dosaItem.basePrice,
          estimatedFees: 27,
          estimatedPayable: 72,
          reason: 'Crispy dinner favourite',
        },
      ]),
    },
  });

  // Sample Hostel Group Meal: 4 friends, Total ₹500, Individual ₹125
  const pizzaItem = pizzaJunction.foodItems[0];
  const group = await prisma.groupMeal.create({
    data: {
      code: 'HOSTEL-402',
      name: 'Block B Pizza & Biryani Night',
      hostUserId: userId,
      restaurantId: pizzaJunction.id,
      totalBudget: 500,
      individualLimit: 125,
      status: 'OPEN',
    },
  });

  const m1 = await prisma.groupMember.create({
    data: { groupMealId: group.id, userId, name: 'Aarav (You)', avatarColor: '#FC8019', individualBudget: 125, isHost: true },
  });
  const m2 = await prisma.groupMember.create({
    data: { groupMealId: group.id, name: 'Rohan (Room 314)', avatarColor: '#16A34A', individualBudget: 125, isHost: false },
  });
  const m3 = await prisma.groupMember.create({
    data: { groupMealId: group.id, name: 'Priya (Block A)', avatarColor: '#2563EB', individualBudget: 125, isHost: false },
  });
  await prisma.groupMember.create({
    data: { groupMealId: group.id, name: 'Karthik (Room 310)', avatarColor: '#9333EA', individualBudget: 125, isHost: false },
  });

  await prisma.groupCartItem.createMany({
    data: [
      { groupMealId: group.id, memberId: m1.id, foodItemId: pizzaItem.id, quantity: 1, unitPrice: pizzaItem.basePrice },
      { groupMealId: group.id, memberId: m2.id, foodItemId: pizzaItem.id, quantity: 1, unitPrice: pizzaItem.basePrice },
      { groupMealId: group.id, memberId: m3.id, foodItemId: pizzaJunction.foodItems[2]?.id || pizzaItem.id, quantity: 1, unitPrice: pizzaJunction.foodItems[2]?.basePrice || pizzaItem.basePrice },
    ],
  });
}

export async function ensureDemoUserExists() {
  await ensureCatalogSeeded();
  const demoEmail = 'student@budgetbite.demo';
  let user = await prisma.user.findUnique({ where: { email: demoEmail } });

  if (!user) {
    const passwordHash = await bcrypt.hash('BudgetBite123', 10);
    user = await prisma.user.create({
      data: {
        name: 'Aarav Sharma',
        email: demoEmail,
        passwordHash,
        phone: '+91 98765 43210',
        isDemo: true,
      },
    });
    await seedDemoUserRecords(user.id);
  }
  return user;
}
