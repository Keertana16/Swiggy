import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Mail, Lock, User, GraduationCap, MapPin, Wallet, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';

export const AuthPage: React.FC = () => {
  const { login, register, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    collegeName: 'National Institute of Technology',
    hostelOrArea: 'Hostel Block B, Campus Road',
    dailyBudget: 150,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register({
          name: form.name,
          email: form.email,
          password: form.password,
          collegeName: form.collegeName,
          hostelOrArea: form.hostelOrArea,
          dailyBudget: Number(form.dailyBudget) || 150,
        });
      }
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Authentication failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      await demoLogin();
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Demo login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex items-center justify-center p-4">
      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-12 bg-white rounded-3xl shadow-card overflow-hidden border border-orange-100">
        {/* Left Branding Panel */}
        <div className="md:col-span-5 bg-[#172337] text-white p-8 flex flex-col justify-between">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FC8019] flex items-center justify-center font-display font-extrabold text-white text-xl">
                B
              </div>
              <div>
                <div className="font-display font-bold text-lg">
                  BudgetBite <span className="text-[#FC8019]">AI</span>
                </div>
                <div className="text-xs text-slate-300">Eat Smart. Spend Smart.</div>
              </div>
            </Link>

            <h2 className="font-display font-bold text-2xl mt-8 leading-snug">
              Your Smart Campus Food Companion
            </h2>
            <p className="text-sm text-slate-300 mt-3 leading-relaxed">
              Track daily food budgets, inspect actual payable checkout prices, plan full-day meals,
              and coordinate hostel group orders effortlessly.
            </p>
          </div>

          <div className="mt-8 p-4 rounded-2xl bg-white/10 border border-white/15 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#FC8019]">
              <Info className="w-4 h-4" />
              DEMONSTRATION ACCOUNT
            </div>
            <div className="text-xs text-slate-200 space-y-1">
              <div>
                Email: <code className="bg-black/30 px-1.5 py-0.5 rounded">student@budgetbite.demo</code>
              </div>
              <div>
                Password: <code className="bg-black/30 px-1.5 py-0.5 rounded">BudgetBite123</code>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDemo}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-4 h-4" />
              One-Click Demo Student Login
            </button>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-8">
          <div className="flex gap-2 p-1 bg-orange-50 rounded-xl w-fit mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                mode === 'login' ? 'bg-white text-[#172337] shadow-sm' : 'text-slate-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                mode === 'register' ? 'bg-white text-[#172337] shadow-sm' : 'text-slate-500'
              }`}
            >
              Create Student Account
            </button>
          </div>

          <h1 className="font-display font-bold text-2xl text-[#172337]">
            {mode === 'login' ? 'Welcome back!' : 'Join BudgetBite AI'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'login'
              ? 'Sign in to view your live daily budget & campus food picks.'
              : 'Set up your student profile and daily spending target in 30 seconds.'}
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FC8019]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="student@college.edu"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FC8019]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FC8019]"
                />
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      College / University
                    </label>
                    <div className="relative">
                      <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={form.collegeName}
                        onChange={(e) => setForm({ ...form, collegeName: e.target.value })}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#FC8019]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Daily Budget (₹)
                    </label>
                    <div className="relative">
                      <Wallet className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="number"
                        min={50}
                        max={2000}
                        value={form.dailyBudget}
                        onChange={(e) => setForm({ ...form, dailyBudget: Number(e.target.value) })}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#FC8019]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hostel / Delivery Location
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={form.hostelOrArea}
                      onChange={(e) => setForm({ ...form, hostelOrArea: e.target.value })}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#FC8019]"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm shadow-md transition disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to BudgetBite AI'
                : 'Create Account & Start'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
