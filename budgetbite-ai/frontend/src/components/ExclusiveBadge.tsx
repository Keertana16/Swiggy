import React from 'react';
import { Sparkles } from 'lucide-react';

export const ExclusiveBadge: React.FC<{ label?: string; className?: string }> = ({
  label = 'BUDGETBITE EXCLUSIVE',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-gradient-to-r from-[#172337] to-[#243B61] text-[#FC8019] border border-[#FC8019]/30 shadow-sm ${className}`}
  >
    <Sparkles className="w-3 h-3 text-[#FC8019]" />
    {label}
  </span>
);

export const VegDot: React.FC<{ isVeg: boolean }> = ({ isVeg }) => (
  <span
    title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    className={`inline-flex items-center justify-center w-4 h-4 rounded-sm border-2 shrink-0 ${
      isVeg ? 'border-[#16A34A]' : 'border-red-600'
    }`}
  >
    <span
      className={`w-2 h-2 rounded-full ${isVeg ? 'bg-[#16A34A]' : 'bg-red-600'}`}
    />
  </span>
);

export const LoadingCards: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-white rounded-2xl p-4 shadow-soft animate-pulse">
        <div className="h-40 bg-orange-100/70 rounded-xl mb-3" />
        <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
        <div className="h-3 bg-slate-100 rounded w-1/2" />
      </div>
    ))}
  </div>
);
