import React, { useState } from 'react';
import { Bot, Send, Sparkles, ShoppingCart, Wallet } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useBudget } from '../context/BudgetContext';
import { ExclusiveBadge, VegDot } from '../components/ExclusiveBadge';

interface AiRecommendation {
  foodItemId: string;
  name: string;
  imageUrl: string;
  isVeg: boolean;
  restaurantName: string;
  deliveryTimeMins: number;
  menuPrice: number;
  actualPayable: number;
  payableWithCoupon: number;
  couponCode: string | null;
  whyRecommended: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  engine?: string;
  recommendations?: AiRecommendation[];
}

const QUICK_PROMPTS = [
  "I'm hungry and have only ₹70.",
  'Suggest dinner under ₹50.',
  'I have ₹100 left for today. What can I eat?',
  'Find vegetarian lunch for three friends under ₹300.',
  'Suggest meals for the next three days with ₹450.',
];

export const AssistantPage: React.FC = () => {
  const { budget, addToCart } = useBudget();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `Hi! I'm BudgetBite AI. I check your real remaining daily budget (₹${
        budget ? Math.max(0, budget.remainingToday) : 90
      } left today), allergies, and actual payable checkout prices across campus restaurants. Try one of the quick prompts below or ask me anything!`,
    },
  ]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await api.post<{
        engine: string;
        usedLlm: boolean;
        reply: string;
        recommendations: AiRecommendation[];
      }>('/ai/chat', { message: trimmed });

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        sender: 'ai',
        text: res.data.reply,
        engine: res.data.usedLlm ? 'Gemini Grounded AI' : 'BudgetBite Deterministic AI',
        recommendations: res.data.recommendations,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          text: getApiErrorMessage(err, 'Could not reach AI assistant right now.'),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 h-[calc(100vh-11rem)] md:h-[calc(100vh-8rem)] flex flex-col">
      {/* Header & Budget Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <ExclusiveBadge label="BUDGETBITE EXCLUSIVE • CONVERSATIONAL AI" className="mb-1" />
          <h1 className="font-display font-bold text-2xl text-[#172337] flex items-center gap-2">
            <Bot className="w-6 h-6 text-[#FC8019]" />
            AI Food Decision Assistant
          </h1>
        </div>
        {budget && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#172337] text-white text-xs font-bold self-start">
            <Wallet className="w-4 h-4 text-[#FC8019]" />
            Remaining Today: ₹{Math.max(0, budget.remainingToday)} / ₹{budget.dailyLimit}
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 shrink-0">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendPrompt(q)}
            className="px-3.5 py-1.5 rounded-full bg-white border border-orange-200 hover:border-[#FC8019] hover:bg-orange-50 text-xs font-semibold text-[#172337] whitespace-nowrap shadow-soft transition"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <div className="flex-1 bg-white rounded-3xl border border-orange-100 shadow-soft p-4 sm:p-5 overflow-y-auto space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-2xl rounded-2xl p-4 text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-[#FC8019] text-white rounded-br-none'
                  : 'bg-[#FFF9F3] border border-orange-100 text-[#172337] rounded-bl-none'
              }`}
            >
              {msg.sender === 'ai' && (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#FC8019] mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{msg.engine || 'BudgetBite AI'}</span>
                </div>
              )}
              <p>{msg.text}</p>

              {msg.recommendations && msg.recommendations.length > 0 && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {msg.recommendations.map((rec) => (
                    <div
                      key={rec.foodItemId}
                      className="bg-white rounded-2xl p-3 border border-orange-100 shadow-soft flex flex-col justify-between"
                    >
                      <div className="flex gap-3">
                        <img
                          src={rec.imageUrl}
                          alt={rec.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <VegDot isVeg={rec.isVeg} />
                            <div className="font-bold text-xs text-[#172337] truncate">
                              {rec.name}
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {rec.restaurantName} • {rec.deliveryTimeMins} mins
                          </div>
                          <div className="mt-1 text-xs">
                            <span className="font-bold text-[#172337]">Menu ₹{rec.menuPrice}</span>
                            <span className="mx-1 text-slate-300">|</span>
                            <span className="font-bold text-[#16A34A]">
                              Payable ₹{rec.actualPayable}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600 mt-2">{rec.whyRecommended}</p>

                      <button
                        onClick={() => addToCart(rec.foodItemId, 1)}
                        className="mt-2.5 w-full py-1.5 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Add to Cart
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="bg-[#FFF9F3] border border-orange-100 rounded-2xl px-4 py-3 text-xs font-semibold text-slate-500 animate-pulse">
              Checking menus, allergies, and actual payable prices...
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="flex gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask e.g. 'I have ₹85 left, suggest a filling veg dinner'..."
          className="flex-1 px-4 py-3 rounded-2xl bg-white border border-orange-200 text-sm shadow-soft focus:outline-none focus:border-[#FC8019]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="px-5 py-3 rounded-2xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm inline-flex items-center gap-2 shadow-md disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Ask AI</span>
        </button>
      </form>
    </div>
  );
};
