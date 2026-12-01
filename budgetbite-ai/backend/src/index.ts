import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import restaurantRoutes from './routes/restaurants';
import budgetRoutes from './routes/budget';
import mealPlannerRoutes from './routes/mealPlanner';
import aiRoutes from './routes/ai';
import cartRoutes from './routes/cart';
import orderRoutes from './routes/orders';
import groupRoutes from './routes/groups';
import miscRoutes from './routes/misc';
import { ensureDemoUserExists } from './services/seedService';

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'BudgetBite AI Backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', restaurantRoutes);
app.use('/api/budget', budgetRoutes);
app.use('/api/meal-planner', mealPlannerRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api', miscRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function start() {
  await ensureDemoUserExists();
  app.listen(PORT, () => {
    console.log(`BudgetBite AI backend running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
