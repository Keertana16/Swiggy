import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  UserPlus,
  Copy,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  ArrowRight,
  LogIn,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { FoodItem, GroupDetailPayload } from '../types';
import { useToast } from '../context/ToastContext';
import { useBudget } from '../context/BudgetContext';
import { ExclusiveBadge, VegDot } from '../components/ExclusiveBadge';

interface GroupSummary {
  id: string;
  code: string;
  name: string;
  totalBudget: number;
  individualLimit: number;
  status: string;
  members: Array<{ id: string; name: string }>;
}

export const GroupMealsPage: React.FC = () => {
  const { showToast } = useToast();
  const { refreshBudget } = useBudget();
  const navigate = useNavigate();

  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [activeGroup, setActiveGroup] = useState<GroupDetailPayload | null>(null);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');

  const [createForm, setCreateForm] = useState({
    name: 'Hostel Block B Dinner',
    totalBudget: 500,
    individualLimit: 125,
  });
  const [joinCode, setJoinCode] = useState('');
  const [friendName, setFriendName] = useState('');
  const [creating, setCreating] = useState(false);

  const loadGroupDetail = async (groupId: string) => {
    try {
      const res = await api.get<GroupDetailPayload>(`/groups/${groupId}`);
      setActiveGroup(res.data);
      if (res.data.members.length > 0 && !selectedMemberId) {
        setSelectedMemberId(res.data.members[0].id);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const loadInitial = async () => {
    try {
      const [grpRes, foodRes] = await Promise.all([
        api.get<{ groups: GroupSummary[] }>('/groups'),
        api.get<{ foods: FoodItem[] }>('/foods'),
      ]);
      setGroups(grpRes.data.groups);
      setFoods(foodRes.data.foods);
      if (grpRes.data.groups.length > 0) {
        await loadGroupDetail(grpRes.data.groups[0].id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.post<GroupDetailPayload>('/groups', createForm);
      setActiveGroup(res.data);
      setSelectedMemberId(res.data.members[0]?.id || '');
      showToast(`Group ${res.data.group.code} created!`, 'success');
      const grpRes = await api.get<{ groups: GroupSummary[] }>('/groups');
      setGroups(grpRes.data.groups);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    try {
      const res = await api.post<GroupDetailPayload>('/groups/join', {
        code: joinCode.trim(),
      });
      setActiveGroup(res.data);
      setSelectedMemberId(res.data.members[0]?.id || '');
      setJoinCode('');
      showToast(`Joined ${res.data.group.name}!`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !friendName.trim()) return;
    try {
      const res = await api.post<GroupDetailPayload>(
        `/groups/${activeGroup.group.id}/members`,
        { name: friendName.trim() }
      );
      setActiveGroup(res.data);
      setFriendName('');
      showToast(`${friendName.trim()} joined the hostel group!`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleAddItem = async (foodItemId: string) => {
    if (!activeGroup) return;
    const memberId = selectedMemberId || activeGroup.members[0]?.id;
    if (!memberId) return;
    try {
      const res = await api.post<GroupDetailPayload>(
        `/groups/${activeGroup.group.id}/items`,
        { memberId, foodItemId, quantity: 1 }
      );
      setActiveGroup(res.data);
      showToast('Added to shared group cart!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!activeGroup) return;
    try {
      const res = await api.delete<GroupDetailPayload>(
        `/groups/${activeGroup.group.id}/items/${itemId}`
      );
      setActiveGroup(res.data);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleGroupCheckout = async () => {
    if (!activeGroup) return;
    try {
      const res = await api.post<{ order: { id: string }; hostShare: number }>(
        `/groups/${activeGroup.group.id}/checkout`
      );
      await refreshBudget();
      showToast(
        `Group order confirmed! Your ₹${res.data.hostShare} share was logged to your budget.`,
        'success'
      );
      navigate(`/orders/${res.data.order.id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const copyInvite = () => {
    if (!activeGroup) return;
    const text = `Join my BudgetBite Hostel Group "${activeGroup.group.name}" using code: ${activeGroup.group.code} (${window.location.origin}/groups)`;
    navigator.clipboard?.writeText(text);
    showToast(`Copied invite link & code ${activeGroup.group.code}!`, 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <ExclusiveBadge label="BUDGETBITE EXCLUSIVE • FAIR SPLIT & INDIVIDUAL CAPS" className="mb-1.5" />
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#172337]">
          Hostel Group Budget Mode
        </h1>
        <p className="text-sm text-slate-600">
          Set a total group budget + per-friend spending limit, share delivery fees fairly, and spot overspenders before ordering.
        </p>
      </div>

      {/* Create / Join / Switch Group */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleCreateGroup}
          className="lg:col-span-6 bg-white rounded-3xl p-5 shadow-soft border border-orange-100 space-y-3"
        >
          <div className="font-bold text-sm text-[#172337] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#FC8019]" /> Create New Hostel Group
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="Group Name"
              className="sm:col-span-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
            />
            <input
              type="number"
              min={100}
              value={createForm.totalBudget}
              onChange={(e) =>
                setCreateForm({ ...createForm, totalBudget: Number(e.target.value) })
              }
              placeholder="Total ₹"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            />
            <input
              type="number"
              min={40}
              value={createForm.individualLimit}
              onChange={(e) =>
                setCreateForm({ ...createForm, individualLimit: Number(e.target.value) })
              }
              placeholder="Per Friend ₹"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white text-xs font-bold"
          >
            {creating ? 'Creating...' : 'Create Group'}
          </button>
        </form>

        <div className="lg:col-span-6 bg-white rounded-3xl p-5 shadow-soft border border-orange-100 space-y-3">
          <div className="font-bold text-sm text-[#172337] flex items-center gap-2">
            <LogIn className="w-4 h-4 text-[#FC8019]" /> Join or Switch Group
          </div>
          <form onSubmit={handleJoinGroup} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter Group Code (e.g. HOSTEL-402)"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold uppercase"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#172337] text-white text-xs font-bold"
            >
              Join
            </button>
          </form>
          {groups.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {groups.map((g) => (
                <button
                  key={g.id}
                  onClick={() => loadGroupDetail(g.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    activeGroup?.group.id === g.id
                      ? 'bg-orange-50 border-[#FC8019] text-[#FC8019]'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {g.code} • {g.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Active Group Workspace */}
      {activeGroup && (
        <div className="space-y-6">
          {/* Group Status Banner */}
          <div className="bg-[#172337] text-white rounded-3xl p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FC8019] text-white text-xs font-bold">
                    CODE: {activeGroup.group.code}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-semibold">
                    {activeGroup.group.status}
                  </span>
                </div>
                <h2 className="font-display font-bold text-2xl mt-2">{activeGroup.group.name}</h2>
              </div>

              <button
                onClick={copyInvite}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Copy className="w-4 h-4 text-[#FC8019]" />
                Copy Demo Invite Link
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
              <div>
                <div className="text-xs text-slate-300">Group Budget</div>
                <div className="font-display font-bold text-2xl">
                  ₹{activeGroup.group.totalBudget}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-300">Individual Cap</div>
                <div className="font-display font-bold text-2xl">
                  ₹{activeGroup.group.individualLimit}/person
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-300">Total Group Payable</div>
                <div className="font-display font-bold text-2xl text-[#FC8019]">
                  ₹{activeGroup.bill.totalAmount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-300">Remaining Group Budget</div>
                <div
                  className={`font-display font-bold text-2xl ${
                    activeGroup.exceedsGroupBudget ? 'text-red-400' : 'text-[#16A34A]'
                  }`}
                >
                  ₹{activeGroup.remainingGroupBudget}
                </div>
              </div>
            </div>

            {activeGroup.exceedsGroupBudget && (
              <div className="mt-4 p-3 rounded-xl bg-red-500/20 border border-red-400 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
                {activeGroup.warningMessage}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Participants & Per-Person Fair Split */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-3xl p-5 shadow-soft border border-orange-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-[#172337] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#FC8019]" />
                    Participants &amp; Fair Cost Split ({activeGroup.members.length})
                  </h3>

                  <form onSubmit={handleAddFriend} className="flex gap-2">
                    <input
                      type="text"
                      value={friendName}
                      onChange={(e) => setFriendName(e.target.value)}
                      placeholder="Simulate friend joining..."
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#FC8019]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl bg-[#172337] text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-[#FC8019]" />
                      Add Friend
                    </button>
                  </form>
                </div>

                <div className="space-y-3">
                  {activeGroup.members.map((m) => (
                    <div
                      key={m.id}
                      className={`p-4 rounded-2xl border transition ${
                        m.exceedsIndividual
                          ? 'bg-red-50/70 border-red-200'
                          : 'bg-[#FFF9F3] border-orange-100'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-full text-white font-bold text-xs flex items-center justify-center"
                            style={{ backgroundColor: m.avatarColor }}
                          >
                            {m.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-sm text-[#172337]">{m.name}</div>
                            <div className="text-[11px] text-slate-500">
                              Individual Limit: ₹{m.individualBudget}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-bold text-sm text-[#172337]">
                            Payable Share: ₹{m.individualPayable}
                          </div>
                          <div
                            className={`text-[11px] font-bold ${
                              m.exceedsIndividual ? 'text-red-600' : 'text-[#16A34A]'
                            }`}
                          >
                            {m.exceedsIndividual
                              ? `Over limit by ₹${Math.abs(m.remainingIndividualBudget)}`
                              : `₹${m.remainingIndividualBudget} left (incl. ₹${m.feeShare} fee split)`}
                          </div>
                        </div>
                      </div>

                      {m.items.length > 0 ? (
                        <div className="mt-3 space-y-1.5 border-t border-orange-100 pt-2.5">
                          {m.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between text-xs bg-white px-3 py-1.5 rounded-lg"
                            >
                              <div className="flex items-center gap-2">
                                <VegDot isVeg={item.isVeg} />
                                <span className="font-medium text-[#172337]">
                                  {item.quantity}x {item.name}
                                </span>
                                <span className="text-slate-400">({item.restaurantName})</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold">₹{item.lineTotal}</span>
                                <button
                                  onClick={() => handleRemoveItem(item.id)}
                                  className="text-slate-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="mt-2 text-[11px] text-slate-400 italic">
                          No dishes selected yet — select this friend on the right to add food.
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Group Bill Breakdown & Checkout */}
              <div className="bg-white rounded-3xl p-5 shadow-soft border border-orange-100 space-y-3">
                <h3 className="font-display font-bold text-base text-[#172337]">
                  Complete Group Bill Breakdown
                </h3>
                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Food Subtotal</span>
                    <span>₹{activeGroup.bill.itemsSubtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shared Delivery + Platform + Packaging + GST</span>
                    <span>₹{activeGroup.sharedFeesTotal}</span>
                  </div>
                  <div className="flex justify-between text-[#16A34A] font-semibold">
                    <span>Fee Split Per Ordering Friend</span>
                    <span>₹{activeGroup.perActiveMemberFeeShare}/person</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-bold text-sm text-[#172337]">
                    <span>Total Group Payable</span>
                    <span className="text-[#FC8019]">₹{activeGroup.bill.totalAmount}</span>
                  </div>
                </div>

                {activeGroup.group.status === 'OPEN' ? (
                  <button
                    onClick={handleGroupCheckout}
                    disabled={activeGroup.bill.itemsSubtotal === 0}
                    className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#E36B09] text-white font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span>Confirm Simulated Group Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    This group order has already been placed!
                  </div>
                )}
              </div>
            </div>

            {/* Add Dishes for Any Friend */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-soft border border-orange-100 space-y-4">
              <div>
                <h3 className="font-display font-bold text-lg text-[#172337]">
                  Add Food to Shared Cart
                </h3>
                <label className="block text-xs font-semibold text-slate-500 mt-2 mb-1">
                  Adding on behalf of:
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-orange-200 bg-[#FFF9F3] text-xs font-bold text-[#172337]"
                >
                  {activeGroup.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Left: ₹{m.remainingIndividualBudget})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {foods.slice(0, 18).map((food) => (
                  <div
                    key={food.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-100 hover:border-[#FC8019] transition"
                  >
                    <img
                      src={food.imageUrl}
                      alt={food.name}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <VegDot isVeg={food.isVeg} />
                        <div className="font-bold text-xs text-[#172337] truncate">{food.name}</div>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {food.restaurant?.name} • ₹{food.basePrice}
                      </div>
                    </div>
                    <button
                      onClick={() => handleAddItem(food.id)}
                      className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-[#FC8019] hover:text-white text-[#FC8019] text-xs font-bold shrink-0 transition"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
