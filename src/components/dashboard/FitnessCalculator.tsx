import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence, useSpring, useTransform } from 'motion/react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import {
  Flame, Scale, Percent, PieChart as PieChartIcon,
  ChevronDown, TrendingUp, Target, Zap, User, ChevronUp
} from 'lucide-react';

type CalculatorTab = 'bmr' | 'bmi' | 'bodyfat' | 'macros';

// ─── Animated Number Counter ────────────────────────────────────────────────
function AnimatedNumber({ value }: { value: number }) {
  const spring = useSpring(0, { bounce: 0, duration: 1000 });
  const display = useTransform(spring, (current) => Math.round(current).toLocaleString());

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  return <motion.span>{display}</motion.span>;
}

export default function FitnessCalculator() {
  const [activeTab, setActiveTab] = useState<CalculatorTab>('bmr');
  const [profileOpen, setProfileOpen] = useState<boolean>(true);

  // ─── Shared Client Profile State ───
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState<number>(25);
  const [weight, setWeight] = useState<number>(75);
  const [height, setHeight] = useState<number>(175);

  // ─── Specific States ───
  // BMR
  const [activity, setActivity] = useState<string>('moderate');
  // Body Fat
  const [waist, setWaist] = useState<number>(82);
  const [neck, setNeck] = useState<number>(38);
  const [hip, setHip] = useState<number>(95);
  // Macros
  const [macroGoal, setMacroGoal] = useState<'bulk' | 'cut' | 'maintain'>('maintain');
  const [macroCals, setMacroCals] = useState<number>(2500);

  const ACTIVITY_LEVELS = [
    { value: 'sedentary', label: 'Sedentary', factor: 1.2 },
    { value: 'light', label: 'Lightly Active', factor: 1.375 },
    { value: 'moderate', label: 'Moderately Active', factor: 1.55 },
    { value: 'active', label: 'Very Active', factor: 1.725 },
    { value: 'extreme', label: 'Extremely Active', factor: 1.9 },
  ];

  const bmrResults = useMemo(() => {
    let bmr = gender === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;
    const factor = ACTIVITY_LEVELS.find((a) => a.value === activity)?.factor ?? 1.55;
    const tdee = bmr * factor;
    return { bmr, tdee, cutting: tdee - 500, bulking: tdee + 300 };
  }, [gender, age, weight, height, activity]);

  const bmiResults = useMemo(() => {
    const heightM = height / 100;
    const bmi = weight / (heightM * heightM);
    let category = 'Obese', color = '#EF4444';
    if (bmi < 18.5) { category = 'Underweight'; color = '#3B82F6'; }
    else if (bmi < 25) { category = 'Normal'; color = '#10B981'; }
    else if (bmi < 30) { category = 'Overweight'; color = '#F59E0B'; }
    const position = Math.min(Math.max(((bmi - 15) / 25) * 100, 0), 100);
    return { bmi: parseFloat(bmi.toFixed(1)), category, color, position };
  }, [weight, height]);

  const bodyFatResults = useMemo(() => {
    let bf = gender === 'male'
      ? 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450
      : 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.22100 * Math.log10(height)) - 450;
    bf = Math.max(bf, 2);
    let category = 'Above Average', color = '#EF4444';
    if (gender === 'male') {
      if (bf < 6) { category = 'Essential'; color = '#EF4444'; }
      else if (bf < 14) { category = 'Athletic'; color = '#10B981'; }
      else if (bf < 18) { category = 'Fitness'; color = '#3B82F6'; }
      else if (bf < 25) { category = 'Average'; color = '#F59E0B'; }
    } else {
      if (bf < 14) { category = 'Essential'; color = '#EF4444'; }
      else if (bf < 21) { category = 'Athletic'; color = '#10B981'; }
      else if (bf < 25) { category = 'Fitness'; color = '#3B82F6'; }
      else if (bf < 32) { category = 'Average'; color = '#F59E0B'; }
    }
    return { bf: parseFloat(bf.toFixed(1)), category, color };
  }, [gender, waist, neck, height, hip]);

  const macroResults = useMemo(() => {
    const ratios = {
      bulk: { protein: 0.30, carbs: 0.45, fats: 0.25 },
      cut: { protein: 0.40, carbs: 0.30, fats: 0.30 },
      maintain: { protein: 0.30, carbs: 0.40, fats: 0.30 },
    };
    const r = ratios[macroGoal];
    return [
      { name: 'Protein', value: macroCals * r.protein, color: '#3B82F6', cals: macroCals * r.protein, grams: Math.round(macroCals * r.protein / 4) },
      { name: 'Carbs', value: macroCals * r.carbs, color: '#F59E0B', cals: macroCals * r.carbs, grams: Math.round(macroCals * r.carbs / 4) },
      { name: 'Fats', value: macroCals * r.fats, color: '#EF4444', cals: macroCals * r.fats, grams: Math.round(macroCals * r.fats / 9) },
    ];
  }, [macroCals, macroGoal]);

  const TABS = [
    { id: 'bmr', label: 'BMR', icon: <Flame size={16} /> },
    { id: 'bmi', label: 'BMI', icon: <Scale size={16} /> },
    { id: 'bodyfat', label: 'Fat %', icon: <Percent size={16} /> },
    { id: 'macros', label: 'Macros', icon: <PieChartIcon size={16} /> },
  ] as const;

  return (
    <div className="flex flex-col gap-3 md:gap-6 mt-4 md:mt-8 relative max-w-6xl w-full mx-auto px-1 md:px-0">

      {/* ─── Horizontal Navigation Tabs ─── */}
      <nav className="liquid-glass-card liquid-glass-border p-1.5 md:p-2 flex flex-row gap-1.5 md:gap-2 overflow-x-auto snap-x hide-scrollbar z-10 w-full">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative flex items-center gap-1.5 md:gap-2 px-3 py-2 md:px-5 md:py-3 rounded-lg text-xs md:text-sm font-medium transition-colors z-10 whitespace-nowrap snap-start flex-1 justify-center
              ${activeTab === tab.id ? 'text-[var(--dash-bg)]' : 'text-[var(--dash-text-secondary)] hover:text-[var(--dash-text-primary)]'}`}
          >
            {activeTab === tab.id && (
              <motion.div
                layoutId="activeTabIndicator"
                className="absolute inset-0 bg-[var(--dash-text-primary)] rounded-lg -z-10 shadow-sm"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <span className="relative z-10">{tab.icon}</span>
            <span className="relative z-10">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* ─── Compact Client Profile Top Bar ─── */}
      <div className="liquid-glass-card liquid-glass-border p-3 md:p-6 z-10 flex flex-col gap-3 md:gap-6">
        <button
          onClick={() => setProfileOpen(!profileOpen)}
          className="flex items-center justify-between w-full md:cursor-default"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-[var(--dash-surface-hover)] border border-[var(--dash-border-subtle)] flex items-center justify-center text-[var(--dash-text-primary)] shrink-0">
              <User size={16} />
            </div>
            <div className="text-left">
              <h3 className="text-sm md:text-base text-[var(--dash-text-primary)] font-semibold font-inter">Client Metrics</h3>
              <p className="text-[10px] md:text-[11px] text-[var(--dash-text-muted)] uppercase tracking-wider">Shared Parameters</p>
            </div>
          </div>
          <div className="md:hidden text-[var(--dash-text-secondary)]">
            {profileOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>
        </button>

        <AnimatePresence>
          {(profileOpen || window.innerWidth >= 768) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="grid grid-cols-4 gap-2 md:gap-4 w-full overflow-hidden"
            >
              <div className="calc-field col-span-2 md:col-span-1">
                <label className="field-label text-[10px] md:text-xs">Gender</label>
                <div className="calc-toggle-group">
                  <button onClick={() => setGender('male')} className={`calc-toggle py-1 md:py-2 text-[10px] md:text-sm ${gender === 'male' ? 'calc-toggle--active' : ''}`}>M</button>
                  <button onClick={() => setGender('female')} className={`calc-toggle py-1 md:py-2 text-[10px] md:text-sm ${gender === 'female' ? 'calc-toggle--active' : ''}`}>F</button>
                </div>
              </div>
              <div className="calc-field col-span-2 md:col-span-1">
                <label className="field-label text-[10px] md:text-xs">Age</label>
                <input type="number" value={age} onChange={(e) => setAge(parseInt(e.target.value) || 0)} className="field-input h-8 md:h-10 text-xs md:text-sm text-center px-1" />
              </div>
              <div className="calc-field col-span-2 md:col-span-1">
                <label className="field-label text-[10px] md:text-xs">Height (cm)</label>
                <input type="number" value={height} onChange={(e) => setHeight(parseFloat(e.target.value) || 0)} className="field-input h-8 md:h-10 text-xs md:text-sm text-center px-1" />
              </div>
              <div className="calc-field col-span-2 md:col-span-1">
                <label className="field-label text-[10px] md:text-xs">Weight (kg)</label>
                <input type="number" value={weight} onChange={(e) => setWeight(parseFloat(e.target.value) || 0)} className="field-input h-8 md:h-10 text-xs md:text-sm text-center px-1" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── Active Calculator Area ─── */}
      <div className="liquid-glass-card liquid-glass-border p-4 md:p-10 min-h-[350px] md:min-h-[500px] relative z-10 overflow-hidden">
        <AnimatePresence mode="wait">

          {/* BMR */}
          {activeTab === 'bmr' && (
            <motion.div key="bmr" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.3 }} className="flex flex-col gap-4 md:gap-8">
              <div className="flex flex-col gap-0.5 md:gap-1">
                <h2 className="text-xl md:text-3xl font-instrument text-[var(--dash-text-primary)]">Metabolic Rate Analysis</h2>
                <p className="text-[var(--dash-text-secondary)] text-[11px] md:text-sm">Determine daily caloric expenditure baselines.</p>
              </div>

              <div className="calc-field max-w-full md:max-w-sm mt-2">
                <label className="field-label text-[11px] md:text-sm">Activity Level</label>
                <div className="select-wrapper">
                  <select value={activity} onChange={(e) => setActivity(e.target.value)} className="field-select h-9 md:h-10 text-xs md:text-sm">
                    {ACTIVITY_LEVELS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                  <ChevronDown className="select-icon" size={14} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 mt-2">
                <div className="calc-result-card calc-result-card--primary p-3 md:p-4 gap-3">
                  <div className="calc-result-icon w-8 h-8 md:w-10 md:h-10"><Flame size={18} /></div>
                  <div>
                    <div className="calc-result-label text-[10px] md:text-xs">Base Metabolic Rate</div>
                    <div className="calc-result-value text-lg md:text-2xl"><AnimatedNumber value={bmrResults.bmr} /> <span className="text-xs">kcal</span></div>
                  </div>
                </div>
                <div className="calc-result-card bg-[var(--dash-surface-hover)] border-[var(--dash-border-subtle)] p-3 md:p-4 gap-3">
                  <div className="calc-result-icon text-[var(--dash-text-primary)] bg-[var(--dash-surface)] w-8 h-8 md:w-10 md:h-10"><Zap size={18} /></div>
                  <div>
                    <div className="calc-result-label text-[10px] md:text-xs">Total Daily Energy (TDEE)</div>
                    <div className="calc-result-value text-[var(--dash-text-primary)] text-lg md:text-2xl"><AnimatedNumber value={bmrResults.tdee} /> <span className="text-xs">kcal</span></div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 md:gap-4 mt-2">
                <div className="calc-result-mini flex-1 bg-[var(--dash-surface-hover)] py-2 px-3 md:p-3">
                  <TrendingUp size={12} />
                  <span className="text-xs md:text-sm">Bulk Phase: <strong className="text-[var(--dash-text-primary)]"><AnimatedNumber value={bmrResults.bulking} /> kcal</strong></span>
                </div>
                <div className="calc-result-mini flex-1 bg-[var(--dash-surface-hover)] text-[#EF4444] py-2 px-3 md:p-3">
                  <Target size={12} />
                  <span className="text-xs md:text-sm">Cut Phase: <strong className="text-[#EF4444]"><AnimatedNumber value={bmrResults.cutting} /> kcal</strong></span>
                </div>
              </div>
            </motion.div>
          )}

          {/* BMI */}
          {activeTab === 'bmi' && (
            <motion.div key="bmi" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.3 }} className="flex flex-col gap-4 md:gap-8">
              <div className="flex flex-col gap-0.5 md:gap-1">
                <h2 className="text-xl md:text-3xl font-instrument text-[var(--dash-text-primary)]">Body Mass Index</h2>
                <p className="text-[var(--dash-text-secondary)] text-[11px] md:text-sm">General weight-to-height ratio indicator.</p>
              </div>

              <div className="flex flex-col items-center justify-center py-6 md:py-12 gap-6 md:gap-8">
                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0.8 }} animate={{ scale: 1 }}
                    className="text-5xl md:text-7xl font-bold font-inter tracking-tighter" style={{ color: bmiResults.color }}
                  >
                    <AnimatedNumber value={bmiResults.bmi} />
                  </motion.div>
                  <div className="text-base md:text-xl font-medium tracking-wide mt-1 md:mt-2" style={{ color: bmiResults.color }}>
                    {bmiResults.category}
                  </div>
                </div>

                <div className="w-full max-w-lg px-2 md:px-4 relative mt-4 md:mt-8">
                  <div className="flex h-2.5 md:h-3 rounded-full overflow-hidden border border-[var(--dash-border-subtle)]">
                    <div className="flex-1 bg-[#3B82F6]" />
                    <div className="flex-1 bg-[#10B981]" />
                    <div className="flex-1 bg-[#F59E0B]" />
                    <div className="flex-1 bg-[#EF4444]" />
                  </div>
                  <motion.div
                    className="absolute top-[-6px] md:top-[-8px] w-[3px] md:w-[4px] h-[22px] md:h-[28px] bg-[var(--dash-text-primary)] rounded-full shadow-sm"
                    initial={{ left: '0%' }}
                    animate={{ left: `${bmiResults.position}%` }}
                    transition={{ type: "spring", stiffness: 50, damping: 15 }}
                    style={{ x: '-50%' }}
                  />
                  <div className="flex justify-between text-[10px] md:text-xs text-[var(--dash-text-muted)] mt-3 md:mt-4 font-medium">
                    <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Body Fat */}
          {activeTab === 'bodyfat' && (
            <motion.div key="bodyfat" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.3 }} className="flex flex-col gap-4 md:gap-8">
              <div className="flex flex-col gap-0.5 md:gap-1">
                <h2 className="text-xl md:text-3xl font-instrument text-[var(--dash-text-primary)]">Body Fat Estimation</h2>
                <p className="text-[var(--dash-text-secondary)] text-[11px] md:text-sm">US Navy measurement-based methodology.</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mt-2">
                <div className="calc-field">
                  <label className="field-label text-[11px] md:text-xs">Waist (cm)</label>
                  <input type="number" value={waist} onChange={(e) => setWaist(parseFloat(e.target.value) || 0)} className="field-input h-9 md:h-10 text-xs md:text-sm" />
                </div>
                <div className="calc-field">
                  <label className="field-label text-[11px] md:text-xs">Neck (cm)</label>
                  <input type="number" value={neck} onChange={(e) => setNeck(parseFloat(e.target.value) || 0)} className="field-input h-9 md:h-10 text-xs md:text-sm" />
                </div>
                {gender === 'female' && (
                  <div className="calc-field col-span-2 md:col-span-1">
                    <label className="field-label text-[11px] md:text-xs">Hip (cm)</label>
                    <input type="number" value={hip} onChange={(e) => setHip(parseFloat(e.target.value) || 0)} className="field-input h-9 md:h-10 text-xs md:text-sm" />
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center justify-center py-4 md:py-8">
                <div className="relative w-32 h-32 md:w-48 md:h-48 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="var(--dash-border)" strokeWidth="8" />
                    <motion.circle
                      cx="50" cy="50" r="42" fill="none" stroke={bodyFatResults.color} strokeWidth="8" strokeLinecap="round"
                      initial={{ strokeDasharray: "0 264" }}
                      animate={{ strokeDasharray: `${(bodyFatResults.bf / 50) * 264} 264` }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                    />
                  </svg>
                  <div className="text-2xl md:text-4xl font-bold font-inter text-[var(--dash-text-primary)] z-10 flex items-baseline">
                    <AnimatedNumber value={bodyFatResults.bf} /><span className="text-sm md:text-xl text-[var(--dash-text-muted)] ml-1">%</span>
                  </div>
                </div>
                <div className="mt-4 md:mt-8 text-center">
                  <div className="text-base md:text-xl font-semibold tracking-wide" style={{ color: bodyFatResults.color }}>{bodyFatResults.category}</div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Macros */}
          {activeTab === 'macros' && (
            <motion.div key="macros" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} transition={{ duration: 0.3 }} className="flex flex-col gap-4 md:gap-8">
              <div className="flex flex-col gap-0.5 md:gap-1">
                <h2 className="text-xl md:text-3xl font-instrument text-[var(--dash-text-primary)]">Macronutrient Split</h2>
                <p className="text-[var(--dash-text-secondary)] text-[11px] md:text-sm">Visualize daily intake distributions.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mt-2">
                <div className="calc-field">
                  <label className="field-label text-[11px] md:text-xs">Target Calories</label>
                  <input type="number" value={macroCals} onChange={(e) => setMacroCals(parseInt(e.target.value) || 0)} className="field-input h-9 md:h-10 text-xs md:text-sm" />
                </div>
                <div className="calc-field">
                  <label className="field-label text-[11px] md:text-xs">Objective</label>
                  <div className="calc-toggle-group">
                    <button onClick={() => setMacroGoal('cut')} className={`calc-toggle py-1 md:py-2 text-[11px] md:text-sm ${macroGoal === 'cut' ? 'calc-toggle--active' : ''}`}>Cut</button>
                    <button onClick={() => setMacroGoal('maintain')} className={`calc-toggle py-1 md:py-2 text-[11px] md:text-sm ${macroGoal === 'maintain' ? 'calc-toggle--active' : ''}`}>Maintain</button>
                    <button onClick={() => setMacroGoal('bulk')} className={`calc-toggle py-1 md:py-2 text-[11px] md:text-sm ${macroGoal === 'bulk' ? 'calc-toggle--active' : ''}`}>Bulk</button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-4 md:gap-8 mt-2">
                <div className="w-full md:w-1/2 h-[160px] md:h-[250px] -mt-2 md:mt-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={macroResults}
                        cx="50%" cy="50%"
                        innerRadius={45} outerRadius={65}
                        paddingAngle={5}
                        dataKey="value"
                        animationDuration={1500}
                        animationEasing="ease-out"
                        stroke="none"
                      >
                        {macroResults.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: 'var(--dash-surface)', border: '1px solid var(--dash-border-subtle)', borderRadius: '8px', boxShadow: 'var(--dash-shadow-sm)', padding: '4px 8px' }}
                        itemStyle={{ color: 'var(--dash-text-primary)', fontWeight: 600, fontSize: '12px' }}
                        formatter={(value: number) => `${Math.round(value)} kcal`}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full md:w-1/2 flex flex-col gap-2 md:gap-3 w-[90%] md:w-full">
                  {macroResults.map((m) => (
                    <div key={m.name} className="flex items-center justify-between p-2 md:p-4 rounded-xl bg-[var(--dash-surface-hover)] border border-[var(--dash-border-subtle)] transition-colors hover:bg-[var(--dash-surface)]">
                      <div className="flex items-center gap-2 md:gap-4">
                        <div className="w-2 h-2 md:w-3 md:h-3 rounded-full" style={{ backgroundColor: m.color }} />
                        <div>
                          <div className="text-[10px] md:text-sm text-[var(--dash-text-muted)] uppercase tracking-wider">{m.name}</div>
                          <div className="font-semibold text-[var(--dash-text-primary)] text-sm md:text-lg">{m.grams}g</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] md:text-sm font-semibold text-[var(--dash-text-primary)] bg-[var(--dash-surface)] px-1.5 py-0.5 md:px-2 md:py-1 rounded border border-[var(--dash-border-subtle)]">{Math.round((m.cals / macroCals) * 100)}%</div>
                        <div className="text-[9px] md:text-xs text-[var(--dash-text-muted)] mt-1">{Math.round(m.cals)} kcal</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
