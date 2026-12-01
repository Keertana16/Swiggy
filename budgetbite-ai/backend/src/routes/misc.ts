import { Router } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { getSwiggyMcpStatus } from '../integrations/swiggyMcp';
import { seedDemoUserRecords } from '../services/seedService';

const router = Router();

router.get('/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.userId! },
      orderBy: { isDefault: 'desc' },
    });
    res.json({ addresses });
  } catch (err) {
    console.error('Get addresses error:', err);
    res.status(500).json({ error: 'Failed to load addresses.' });
  }
});

router.post('/addresses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const label = String(req.body?.label || '').trim();
    const fullAddress = String(req.body?.fullAddress || '').trim();
    const landmark = String(req.body?.landmark || '').trim();
    const area = String(req.body?.area || 'Campus Area').trim();
    const isDefault = Boolean(req.body?.isDefault);

    if (!label || !fullAddress) {
      res.status(400).json({ error: 'Label and full address are required.' });
      return;
    }

    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.userId! },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: { userId: req.userId!, label, fullAddress, landmark, area, isDefault },
    });
    res.status(201).json({ address });
  } catch (err) {
    console.error('Create address error:', err);
    res.status(500).json({ error: 'Failed to save address.' });
  }
});

router.delete('/addresses/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    await prisma.address.deleteMany({
      where: { id: String(req.params.id), userId: req.userId! },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete address error:', err);
    res.status(500).json({ error: 'Failed to delete address.' });
  }
});

router.get('/coupons', async (_req, res) => {
  try {
    const coupons = await prisma.coupon.findMany({ where: { isActive: true } });
    res.json({ coupons });
  } catch (err) {
    console.error('Get coupons error:', err);
    res.status(500).json({ error: 'Failed to load coupons.' });
  }
});

router.get('/integrations/swiggy-mcp', (_req, res) => {
  res.json({ swiggyMcp: getSwiggyMcpStatus() });
});

router.post('/demo/reset', requireAuth, async (req: AuthRequest, res) => {
  try {
    await seedDemoUserRecords(req.userId!);
    res.json({ message: 'Demo data reset successfully!' });
  } catch (err) {
    console.error('Reset demo error:', err);
    res.status(500).json({ error: 'Failed to reset demo data.' });
  }
});

export default router;
