import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { AuthRequest, requireAuth, signToken } from '../middleware/auth';
import { ensureDemoUserExists } from '../services/seedService';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  collegeName: z.string().optional(),
  hostelOrArea: z.string().optional(),
  dailyBudget: z.number().min(50).max(5000).optional(),
});

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
      return;
    }

    const { name, email, password, phone, collegeName, hostelOrArea, dailyBudget } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const daily = dailyBudget || 150;

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        phone: phone || '+91 98765 00000',
        profile: {
          create: {
            collegeName: collegeName || 'Campus University',
            hostelOrArea: hostelOrArea || 'Hostel Block A',
            foodPreference: 'BOTH',
            allergies: '[]',
            defaultLocation: hostelOrArea || 'Hostel Block A, Main Campus',
          },
        },
        budget: {
          create: {
            dailyLimit: daily,
            breakfastLimit: Math.round(daily * 0.2),
            lunchLimit: Math.round(daily * 0.4),
            dinnerLimit: Math.round(daily * 0.27),
            reserveLimit: Math.round(daily * 0.13),
            weeklyLimit: daily * 7,
            monthlyLimit: daily * 30,
          },
        },
        cart: { create: {} },
        addresses: {
          create: {
            label: 'Hostel / Campus',
            fullAddress: hostelOrArea || 'Hostel Block A, Main Campus',
            landmark: 'Main Gate',
            area: 'Campus Area',
            isDefault: true,
          },
        },
      },
      include: { profile: true, budget: true },
    });

    const token = signToken(user.id, user.email);
    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isDemo: user.isDemo,
        profile: user.profile,
        budget: user.budget,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    if (email === 'student@budgetbite.demo') {
      await ensureDemoUserExists();
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true, budget: true },
    });

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user.id, user.email);
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isDemo: user.isDemo,
        profile: user.profile,
        budget: user.budget,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/demo-login', async (_req, res) => {
  try {
    const demoUser = await ensureDemoUserExists();
    const fullUser = await prisma.user.findUnique({
      where: { id: demoUser.id },
      include: { profile: true, budget: true },
    });

    if (!fullUser) {
      res.status(500).json({ error: 'Demo user could not be initialized.' });
      return;
    }

    const token = signToken(fullUser.id, fullUser.email);
    res.json({
      token,
      user: {
        id: fullUser.id,
        name: fullUser.name,
        email: fullUser.email,
        phone: fullUser.phone,
        isDemo: fullUser.isDemo,
        profile: fullUser.profile,
        budget: fullUser.budget,
      },
    });
  } catch (err) {
    console.error('Demo login error:', err);
    res.status(500).json({ error: 'Demo login failed.' });
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { profile: true, budget: true },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isDemo: user.isDemo,
        profile: user.profile,
        budget: user.budget,
      },
    });
  } catch (err) {
    console.error('Auth me error:', err);
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

router.put('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      name,
      phone,
      collegeName,
      hostelOrArea,
      foodPreference,
      allergies,
      defaultLocation,
    } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: req.userId },
      data: {
        ...(name ? { name: String(name).trim() } : {}),
        ...(phone ? { phone: String(phone).trim() } : {}),
      },
    });

    const allergiesStr = Array.isArray(allergies)
      ? JSON.stringify(allergies)
      : typeof allergies === 'string'
      ? allergies
      : undefined;

    const updatedProfile = await prisma.studentProfile.upsert({
      where: { userId: req.userId! },
      update: {
        ...(collegeName !== undefined ? { collegeName } : {}),
        ...(hostelOrArea !== undefined ? { hostelOrArea } : {}),
        ...(foodPreference !== undefined ? { foodPreference } : {}),
        ...(allergiesStr !== undefined ? { allergies: allergiesStr } : {}),
        ...(defaultLocation !== undefined ? { defaultLocation } : {}),
      },
      create: {
        userId: req.userId!,
        collegeName: collegeName || 'National Institute of Technology',
        hostelOrArea: hostelOrArea || 'Hostel Block B',
        foodPreference: foodPreference || 'BOTH',
        allergies: allergiesStr || '[]',
        defaultLocation: defaultLocation || 'Hostel Block B, Main Campus',
      },
    });

    res.json({
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        isDemo: updatedUser.isDemo,
        profile: updatedProfile,
      },
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

export default router;
