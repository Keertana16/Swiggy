import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Wallet,
  Utensils,
  Calculator,
  LifeBuoy,
  Users,
  TrendingUp,
  Bot,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ExclusiveBadge } from '../components/ExclusiveBadge';

const EXCLUSIVE_FEATURES = [
  {
    icon: Wallet,
    title: 'AI Daily Food Budget Manager',
    desc: 'Set daily, meal-wise (breakfast, lunch, dinner) and emergency limits. Updates automatically after every confirmed order.',
  },
  {
    icon: Sparkles,
    title: 'Smart Daily Meal Planner',
    desc: 'Generate a full day of breakfast, lunch, snack & dinner from real restaurant menus within your budget and swap any meal.',
  },
  {
    icon: Calculator,
    title: 'Actual Payable Price Intelligence',
    desc: 'Never get surprised at checkout. See item price + delivery + platform fee + packaging + GST before you order.',
  },
  {
    icon: LifeBuoy,
    title: 'Smart Budget Rescue',
    desc: 'Exceeded your daily budget? Instantly discover cheaper dishes, combos, coupons & cross-restaurant swaps that fit.',
  },
  {
    icon: Users,
    title: 'Hostel Group Budget Mode',
    desc: 'Invite hostel friends via group code, enforce individual spending limits, and split delivery & taxes fairly.',
  },
  {
    icon: TrendingUp,
    title: 'Monthly Food Budget Forecast',
    desc: 'Track daily burn rate, projected month-end spend, and get actionable savings tips before you run short.',
  },
  {
    icon: Bot,
    title: 'AI Food Decision Assistant',
    desc: 'Ask "I have ₹70 left, what can I eat?" and get verified, allergy-safe picks with one-click Add to Cart.',
  },
  {
    icon: BarChart3,
    title: 'Budget-Aware Food Insights',
    desc: 'Visual weekly & monthly charts, average meal cost, favourite campus spots, and real coupon savings.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Riya Nair (Demo Student)',
    campus: 'B.Tech CSE, Year 3 • Hostel Block A',
    quote:
      'I used to think a ₹65 meal cost ₹65 until checkout hit ₹98. Actual Payable Intelligence saved me nearly ₹600 this month!',
  },
  {
    name: 'Karthik Reddy (Demo Student)',
    campus: 'M.Sc Physics • Day Scholar',
    quote:
      'Hostel Group Budget Mode makes late-night orders with 4 friends effortless—everyone stays under ₹125 and fees split fairly.',
  },
  {
    name: 'Ananya Verma (Demo Student)',
    campus: 'MBA Year 1 • Campus Residency',
    quote:
      'The AI Meal Planner maps out my whole ₹150 day in seconds using real local tiffin houses.',
  },
];

export const LandingPage: React.FC = () => {
  const { user, demoLogin } = useAuth();
  const navigate = useNavigate();

  const handleStartOrdering = async () => {
    if (user) {
      navigate('/dashboard');
      return;
    }
    navigate('/auth');
  };

  const handleInstantDemo = async () => {
    await demoLogin();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#FFF9F3] text-[#202124]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-orange-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FC8019] flex items-center justify-center font-display font-extrabold text-white text-xl shadow">
              B
            </div>
            <div>
              <div className="font-display font-extrabold text-xl text-[#172337] tracking-tight">
                BudgetBite <span className="text-[#FC8019]">AI</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500">Eat Smart. Spend Smart.</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#ai-features"
              className="hidden sm:inline-block text-sm font-semibold text-slate-700 hover:text-[#FC8019]"
            >
              AI Features
            </a>
            <a
              href="#how-it-works"
              className="hidden sm:inline-block text-sm font-semibold text-slate-700 hover:text-[#FC8019]"
            >
              How It Works
            </a>
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-sm font-bold shadow-sm transition"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-[#172337] hover:bg-orange-50 transition"
                >
                  Login
                </Link>
                <button
                  onClick={handleInstantDemo}
                  className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-sm font-bold shadow-sm transition"
                >
                  Try Demo
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-100 text-[#172337] text-xs font-bold">
              <Sparkles className="w-4 h-4 text-[#FC8019]" />
              AI-Powered Student Food Intelligence • Eat what you love. Spend what you can.
            </div>

            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-[#172337] leading-[1.1]">
              Eat Smart. <br />
              <span className="text-[#FC8019]">Spend Smart.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Built for college students, hostelers, and day scholars. Order delicious campus meals
              while tracking your <span className="font-semibold text-[#172337]">daily food budget</span>,
              checking <span className="font-semibold text-[#172337]">actual payable prices</span>{' '}
              (with delivery, fees &amp; GST), planning whole-day meals, and splitting group orders fairly.
            </p>

            <div className="flex flex-wrap gap-3.5 pt-2">
              <button
                onClick={handleStartOrdering}
                className="px-6 py-3.5 rounded-2xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-base shadow-lg shadow-orange-500/25 inline-flex items-center gap-2 transition"
              >
                <span>Start Ordering</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <a
                href="#ai-features"
                className="px-6 py-3.5 rounded-2xl bg-[#172337] hover:bg-slate-800 text-white font-bold text-base inline-flex items-center gap-2 transition"
              >
                <Sparkles className="w-5 h-5 text-[#FC8019]" />
                <span>Explore AI Features</span>
              </a>
              {!user && (
                <button
                  onClick={handleInstantDemo}
                  className="px-5 py-3.5 rounded-2xl bg-white border border-orange-200 text-[#172337] hover:bg-orange-50 font-bold text-sm transition"
                >
                  1-Click Student Demo Login
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-md">
              <div className="p-3 rounded-2xl bg-white shadow-soft border border-orange-100">
                <div className="font-display font-bold text-xl text-[#FC8019]">₹25+</div>
                <div className="text-xs text-slate-500">Student tiffins</div>
              </div>
              <div className="p-3 rounded-2xl bg-white shadow-soft border border-orange-100">
                <div className="font-display font-bold text-xl text-[#16A34A]">100%</div>
                <div className="text-xs text-slate-500">Fee transparency</div>
              </div>
              <div className="p-3 rounded-2xl bg-white shadow-soft border border-orange-100">
                <div className="font-display font-bold text-xl text-[#172337]">8 AI</div>
                <div className="text-xs text-slate-500">Budget tools</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
              <img
                src="/images/hero-feast.jpg"
                alt="Fresh Indian student meals"
                className="w-full h-[360px] sm:h-[440px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#172337]/80 via-transparent to-transparent" />

              {/* Floating Live Preview Card */}
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-orange-100">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <ExclusiveBadge label="Your Budget Today" className="mb-1" />
                    <div className="font-bold text-[#172337] text-sm sm:text-base">
                      ₹150 Daily Limit • ₹60 Spent •{' '}
                      <span className="text-[#16A34A]">₹90 Remaining</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-500">Actual Payable Check</div>
                    <div className="text-xs font-bold text-[#FC8019]">Mini Meals: ₹65 → ₹96</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Students Need BudgetBite */}
      <section className="bg-white py-16 border-y border-orange-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FC8019]">
                Why Student Budget Management Matters
              </span>
              <h2 className="font-display font-bold text-3xl text-[#172337]">
                Stop Guessing What a ₹65 Meal Actually Costs
              </h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Most food apps show you ₹65 on the menu—then surprise you with ₹20 delivery, ₹5
                platform fee, packaging, and GST for an ₹98 bill. Across 30 days, hidden fees and
                impulsive orders silently break your monthly hostel allowance.
              </p>
              <ul className="space-y-2.5 pt-2">
                {[
                  'Real-time Actual Payable Price Intelligence before you add to cart',
                  'Daily, meal-wise, and monthly budget tracking tied to confirmed orders only',
                  'Instant Smart Budget Rescue when an order exceeds your remaining limit',
                  'Verified Swiggy Builders Club MCP architecture ready for live connection',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm text-[#172337] font-medium">
                    <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <img
                src="/images/food-dosa.jpg"
                alt="Masala Dosa"
                className="rounded-2xl h-44 w-full object-cover shadow-soft"
              />
              <img
                src="/images/food-biryani.jpg"
                alt="Chicken Biryani"
                className="rounded-2xl h-44 w-full object-cover shadow-soft mt-6"
              />
              <img
                src="/images/food-meals.jpg"
                alt="South Indian Mini Meals"
                className="rounded-2xl h-44 w-full object-cover shadow-soft -mt-4"
              />
              <img
                src="/images/food-sandwich.jpg"
                alt="Grilled Sandwich"
                className="rounded-2xl h-44 w-full object-cover shadow-soft mt-2"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 8 Exclusive Features */}
      <section id="ai-features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <ExclusiveBadge className="mb-3" />
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#172337]">
            8 Student-First AI Differentiators
          </h2>
          <p className="text-slate-600 mt-3 text-sm sm:text-base">
            Familiar food-delivery comfort paired with intelligent budget protection built
            specifically for campus life.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {EXCLUSIVE_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white rounded-2xl p-5 shadow-soft border border-orange-100 hover:shadow-card hover:-translate-y-0.5 transition"
              >
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#FC8019] flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <ExclusiveBadge label="EXCLUSIVE" className="mb-2" />
                <h3 className="font-display font-bold text-base text-[#172337]">{f.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-[#172337] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="font-display font-bold text-3xl">How BudgetBite AI Works</h2>
            <p className="text-slate-300 text-sm mt-2">
              Three simple steps from setting your allowance to tracking every rupee.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Set Your Student Budget',
                desc: 'Choose a daily limit (e.g. ₹150) and monthly cap (e.g. ₹4,500), plus your veg/non-veg & allergy profile.',
              },
              {
                step: '02',
                title: 'Plan or Ask Budget AI',
                desc: 'Use AI Meal Planner, Ask Budget AI, or Explore Food with transparent Actual Payable prices and Smart Budget Rescue.',
              },
              {
                step: '03',
                title: 'Order & Track Spend Automatically',
                desc: 'Confirm simulated solo or Hostel Group orders—your spending dashboard and monthly forecast update immediately.',
              },
            ].map((s) => (
              <div
                key={s.step}
                className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3"
              >
                <div className="font-display font-extrabold text-3xl text-[#FC8019]">{s.step}</div>
                <h3 className="font-bold text-lg">{s.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Student Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
            Demo Content — Simulated Campus Stories
          </span>
          <h2 className="font-display font-bold text-3xl text-[#172337] mt-3">
            Loved by Demo Students Across Campus
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="bg-white rounded-2xl p-6 shadow-soft border border-orange-100 flex flex-col justify-between"
            >
              <div>
                <div className="flex gap-1 text-[#FC8019] mb-3">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-slate-600 italic leading-relaxed">"{t.quote}"</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100">
                <div className="font-bold text-sm text-[#172337]">{t.name}</div>
                <div className="text-xs text-slate-500">{t.campus}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-orange-100 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-[#172337]">
            <Utensils className="w-4 h-4 text-[#FC8019]" />
            BudgetBite AI — Eat what you love. Spend what you can.
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>Demo Platform • Simulated Payments &amp; Modular Swiggy MCP Adapter</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
