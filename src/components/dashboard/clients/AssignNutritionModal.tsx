import React, { useState, useEffect } from 'react';
import { X, Utensils, Sparkles, Droplets } from 'lucide-react';
import type { ClientNutritionPlan } from './ClientsPage';

interface AssignNutritionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (nutritionPlan: ClientNutritionPlan) => void;
  initialPlan?: ClientNutritionPlan;
  clientName: string;
  clientGoal?: string;
  clientWeight?: number;
}

export default function AssignNutritionModal({
  isOpen,
  onClose,
  onSave,
  initialPlan,
  clientName,
  clientGoal,
  clientWeight = 160,
}: AssignNutritionModalProps) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState<number>(2000);
  const [protein, setProtein] = useState<number>(160);
  const [carbs, setCarbs] = useState<number>(200);
  const [fats, setFats] = useState<number>(60);
  const [waterTarget, setWaterTarget] = useState('3.5L');
  const [foodPreferences, setFoodPreferences] = useState('');

  useEffect(() => {
    if (initialPlan) {
      setName(initialPlan.name || '');
      setCalories(initialPlan.calories || 2000);
      setProtein(initialPlan.protein || 160);
      setCarbs(initialPlan.carbs || 200);
      setFats(initialPlan.fats || 60);
      setWaterTarget(initialPlan.waterTarget || '3.5L');
      setFoodPreferences(initialPlan.foodPreferences?.join(', ') || '');
    } else {
      // Generate initial smart defaults based on goal
      if (clientGoal === 'Cutting') {
        setName(`${clientName}'s Fat Loss Cut`);
        setCalories(Math.round(clientWeight * 11));
        setProtein(Math.round(clientWeight * 1.1));
        setCarbs(Math.round(clientWeight * 1.0));
        setFats(Math.round(clientWeight * 0.35));
      } else if (clientGoal === 'Bulking') {
        setName(`${clientName}'s Growth Bulk`);
        setCalories(Math.round(clientWeight * 17));
        setProtein(Math.round(clientWeight * 1.0));
        setCarbs(Math.round(clientWeight * 2.2));
        setFats(Math.round(clientWeight * 0.45));
      } else {
        setName(`${clientName}'s Macro Plan`);
        setCalories(Math.round(clientWeight * 14));
        setProtein(Math.round(clientWeight * 1.0));
        setCarbs(Math.round(clientWeight * 1.5));
        setFats(Math.round(clientWeight * 0.4));
      }
      setWaterTarget('3.5L');
      setFoodPreferences('');
    }
  }, [initialPlan, isOpen, clientName, clientGoal, clientWeight]);

  if (!isOpen) return null;

  // Preset generators
  const applyPreset = (type: 'cut' | 'bulk' | 'recomp') => {
    if (type === 'cut') {
      setName('Fat Loss Deficit');
      const c = Math.round(clientWeight * 11);
      const p = Math.round(clientWeight * 1.1);
      const f = Math.round(clientWeight * 0.35);
      const cb = Math.round((c - (p * 4 + f * 9)) / 4);
      setCalories(c); setProtein(p); setFats(f); setCarbs(Math.max(80, cb));
    } else if (type === 'bulk') {
      setName('Hypertrophy Surplus');
      const c = Math.round(clientWeight * 17);
      const p = Math.round(clientWeight * 1.0);
      const f = Math.round(clientWeight * 0.45);
      const cb = Math.round((c - (p * 4 + f * 9)) / 4);
      setCalories(c); setProtein(p); setFats(f); setCarbs(cb);
    } else {
      setName('Recomp & Recovery');
      const c = Math.round(clientWeight * 14);
      const p = Math.round(clientWeight * 1.0);
      const f = Math.round(clientWeight * 0.4);
      const cb = Math.round((c - (p * 4 + f * 9)) / 4);
      setCalories(c); setProtein(p); setFats(f); setCarbs(cb);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name || 'Nutrition Plan',
      calories,
      protein,
      carbs,
      fats,
      waterTarget,
      foodPreferences: foodPreferences ? foodPreferences.split(',').map(s => s.trim()).filter(Boolean) : [],
      assignedAt: new Date().toISOString().split('T')[0],
    });
    onClose();
  };

  const inputClasses = "w-full px-3 py-2 rounded-lg bg-[#101010] border border-white/[0.07] focus:outline-none focus:border-[#d5f602]/50 text-white placeholder-white/25 text-xs transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-lg rounded-xl bg-[#0b0b0b] border border-white/[0.07] shadow-2xl p-6 z-10 animate-fade-rise">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <div className="w-7 h-7 rounded-lg bg-[#d5f602]/10 flex items-center justify-center text-[#d5f602]">
            <Utensils size={15} />
          </div>
          <h2 className="text-lg font-semibold text-white">Assign Nutrition Plan</h2>
        </div>
        <p className="text-xs text-white/50 mb-5 pl-9">
          Set daily targets and macros for <span className="text-white font-medium">{clientName}</span>.
        </p>

        {/* Quick Presets */}
        <div className="mb-5 p-3 rounded-lg bg-white/[0.03] border border-white/[0.07]">
          <div className="flex items-center gap-1.5 text-[11px] text-white/60 font-medium mb-2">
            <Sparkles size={12} className="text-[#d5f602]" /> Instant AI Presets
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => applyPreset('cut')}
              className="flex-1 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-medium text-white/80 transition-colors border border-white/5"
            >
              Fat Loss Cut
            </button>
            <button
              type="button"
              onClick={() => applyPreset('bulk')}
              className="flex-1 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-medium text-white/80 transition-colors border border-white/5"
            >
              Clean Bulk
            </button>
            <button
              type="button"
              onClick={() => applyPreset('recomp')}
              className="flex-1 py-1.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-medium text-white/80 transition-colors border border-white/5"
            >
              Recomp
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 font-inter">
          <div>
            <label className="text-[11px] font-medium text-white/40 block mb-1">Plan Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClasses}
              placeholder="e.g. Hypertrophy Surplus 3,000"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-white/40 block mb-1">Daily Calories (kcal)</label>
              <input
                type="number"
                required
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value))}
                className={inputClasses}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-white/40 block mb-1 flex items-center gap-1">
                <Droplets size={11} className="text-sky-400" /> Water Target
              </label>
              <input
                type="text"
                value={waterTarget}
                onChange={(e) => setWaterTarget(e.target.value)}
                className={inputClasses}
                placeholder="e.g. 3.5L"
              />
            </div>
          </div>

          {/* Macros Grid */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-medium text-white/40 block mb-1">Protein (g)</label>
              <input
                type="number"
                required
                value={protein}
                onChange={(e) => setProtein(Number(e.target.value))}
                className={inputClasses}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-white/40 block mb-1">Carbs (g)</label>
              <input
                type="number"
                required
                value={carbs}
                onChange={(e) => setCarbs(Number(e.target.value))}
                className={inputClasses}
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-white/40 block mb-1">Fats (g)</label>
              <input
                type="number"
                required
                value={fats}
                onChange={(e) => setFats(Number(e.target.value))}
                className={inputClasses}
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-white/40 block mb-1">Food Preferences / Restrictions (comma separated)</label>
            <input
              type="text"
              value={foodPreferences}
              onChange={(e) => setFoodPreferences(e.target.value)}
              className={inputClasses}
              placeholder="e.g. Dairy Free, High Protein, Gluten Free"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#d5f602] hover:bg-[#e2fa36] text-black text-xs font-semibold transition-colors cursor-pointer"
            >
              Save Nutrition Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
