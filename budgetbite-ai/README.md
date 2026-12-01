# BudgetBite AI — AI-Powered Student Food Ordering, Budget Intelligence & Meal Planning Platform

> **Eat Smart. Spend Smart.**  
> *Core Promise: Eat what you love. Spend what you can.*

BudgetBite AI is a full-stack student food ordering and budget intelligence platform built with **React + TypeScript + Tailwind CSS + Recharts** on the frontend and **Node.js + Express + TypeScript + Prisma + SQLite** on the backend.

---

## Core Differentiators (`BUDGETBITE EXCLUSIVE`)

1. **AI Daily Food Budget Manager**: Daily, meal-wise (Breakfast, Lunch, Dinner, Reserve), weekly, and monthly limits. Updates **only after simulated order confirmation** (abandoned carts never count).
2. **Smart Daily Meal Planner**: Generates 2-, 3-, or 4-meal day plans from real local database menus matching budget, veg/non-veg preference, allergies, and prior daily spending, with one-click meal swapping and live recalculation.
3. **Actual Payable Price Intelligence**: Computes item price + quantity + delivery fee + platform fee + packaging charge + 5% GST − valid coupon discount before you add to cart or checkout.
4. **Smart Budget Rescue**: Automatically alerts when a selection exceeds your remaining budget and compares cheaper same-restaurant dishes, cross-restaurant options, smaller combos, valid coupons, and Hostel Group splits.
5. **Hostel Group Budget Mode**: Shareable group codes (e.g. `HOSTEL-402`), simulated participant joining, total & individual spending caps, fair splitting of delivery/platform/packaging/taxes, and overspend warnings.
6. **Monthly Food Budget Forecast**: Calculates daily burn rate, recommended daily spending limit for remaining days in the month, projected month-end variance, and week-over-week savings.
7. **AI Food Decision Assistant**: Conversational assistant grounded strictly in real database menus, allergy filters, and your remaining budget (supports optional `GEMINI_API_KEY` with a deterministic rule-based NLP fallback).
8. **Budget-Aware Food Insights**: Interactive charts for weekly spending, meal-wise totals, veg vs. non-veg split, most ordered dish, favourite restaurant, and coupon savings.

---

## Project Structure

```text
budgetbite-ai/
├── .env.example
├── README.md
├── backend/
│   ├── .env
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── index.ts
│       ├── ai/
│       │   └── recommendationEngine.ts
│       ├── integrations/
│       │   └── swiggyMcp.ts
│       ├── middleware/
│       │   └── auth.ts
│       ├── routes/
│       │   ├── ai.ts
│       │   ├── auth.ts
│       │   ├── budget.ts
│       │   ├── cart.ts
│       │   ├── groups.ts
│       │   ├── mealPlanner.ts
│       │   ├── misc.ts
│       │   ├── orders.ts
│       │   └── restaurants.ts
│       ├── services/
│       │   ├── budgetService.ts
│       │   └── seedService.ts
│       └── utils/
│           ├── pricing.ts
│           └── prisma.ts
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts
    ├── public/
    │   └── images/
    └── src/
        ├── App.tsx
        ├── index.css
        ├── main.tsx
        ├── components/
        ├── context/
        ├── pages/
        ├── services/
        └── types/
```

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
# Backend
cd budgetbite-ai/backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` into `backend/.env` if needed (a working local `backend/.env` is already included):
```env
PORT=5000
DATABASE_URL="file:./dev.db"
JWT_SECRET="budgetbite-local-jwt-secret-key-2026"
FRONTEND_URL="http://localhost:5173"

# Optional: enables Gemini-phrased grounded AI Assistant replies
# GEMINI_API_KEY=""

# Optional: Swiggy Builders Club Food MCP OAuth 2.1 token
# SWIGGY_MCP_URL="https://mcp.swiggy.com/food"
# SWIGGY_MCP_ACCESS_TOKEN=""
```

### 3. Initialise Database & Seed Demo Data
```bash
cd budgetbite-ai/backend
npx prisma generate
npx prisma db push
npm run prisma:seed
```

### 4. Start Backend & Frontend
In Terminal 1 (Backend on `http://localhost:5000`):
```bash
cd budgetbite-ai/backend
npm run dev
```

In Terminal 2 (Frontend on `http://localhost:5173`):
```bash
cd budgetbite-ai/frontend
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Demonstration Account

- **Email**: `student@budgetbite.demo`
- **Password**: `BudgetBite123`
- **One-Click Demo Login** is also available directly on the Landing and Auth pages.
- Use **"Reset Demo Data"** on the Profile page anytime to restore the initial competition state.

---

## Local Data vs External Credentials

| Capability | Works Locally (No Keys Needed) | Optional External Credentials |
|---|---|---|
| Auth, Restaurants, Cart, Simulated Checkout, Order Tracking | Yes (SQLite + Prisma) | — |
| Daily Budget Manager, Monthly Forecast, Insights | Yes | — |
| Smart Daily Meal Planner & Smart Budget Rescue | Yes | — |
| Hostel Group Budget Mode | Yes | — |
| AI Food Decision Assistant | Yes (Deterministic Rule-Based Engine) | `GEMINI_API_KEY` for natural-language phrasing grounded in DB picks |
| Live Swiggy Discovery | Demo Mode fallback (`MCP Not Connected`) | `SWIGGY_MCP_ACCESS_TOKEN` (OAuth 2.1 + PKCE via Swiggy Builders Club) |

---

## Connecting Swiggy MCP (`https://mcp.swiggy.com/food`)

BudgetBite AI includes a modular adapter in `backend/src/integrations/swiggyMcp.ts` aligned with the official Swiggy Builders Club specification (`https://mcp.swiggy.com/builders/` & `https://github.com/Swiggy/swiggy-mcp-server-manifest`):
- Uses **Streamable HTTP (JSON-RPC 2.0)** against `https://mcp.swiggy.com/food` with **OAuth 2.1 + PKCE** user-delegated access tokens.
- Documented Food MCP tools supported in the adapter layer: `search_restaurants`, `search_menu`, `get_restaurant_menu`, `get_food_cart`, `update_food_cart`, `flush_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `get_addresses`, `create_address`, `delete_address`.
- When `SWIGGY_MCP_ACCESS_TOKEN` is obtained after Swiggy Builders Club approval and OAuth PKCE sign-in, place it in `backend/.env` and restart the backend; the UI status indicator automatically switches from **"MCP Not Connected — Using Demo Data"** to **"Connected to Swiggy MCP"**.
- All orders in Demo Mode are simulated and never charge real payment instruments or place real orders without explicit user confirmation.
