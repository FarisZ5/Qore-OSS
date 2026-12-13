import React, { useState } from 'react';
import {
  X,
  TrendingDown,
  TrendingUp,
  Activity,
  Dumbbell,
  CalendarDays,
  Edit3,
  Sparkles,
  Utensils,
  Tag,
  Plus,
  Flame,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { Client, ClientNutritionPlan } from './ClientsPage';
import { getProgressPhotoPlaceholderDataUri } from '../../../lib/placeholders';

interface ClientDetailDrawerProps {
  client: Client | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onGenerateWorkout?: () => void;
  onOpenNutritionModal?: () => void;
  onUpdateClient?: (updatedClient: Partial<Client> & { id: string }) => void;
  availablePrograms?: { id: string; name: string }[];
}

export default function ClientDetailDrawer({
  client,
  isOpen,
  onClose,
  onEdit,
  onGenerateWorkout,
  onOpenNutritionModal,
  onUpdateClient,
  availablePrograms = []
}: ClientDetailDrawerProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [newTag, setNewTag] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newNote, setNewNote] = useState('');

  // Editing measurements inline
  const [isEditingMeasurements, setIsEditingMeasurements] = useState(false);
  const [measurementsForm, setMeasurementsForm] = useState({
    waist: client?.measurements?.waist || 0,
    chest: client?.measurements?.chest || 0,
    arms: client?.measurements?.arms || 0,
    legs: client?.measurements?.legs || 0,
    neck: client?.measurements?.neck || 0,
  });

  if (!isOpen || !client) return null;

  const bmi = client.height ? (client.currentWeight / (client.height * client.height)) * 703 : null;

  // Add Tag
  const handleAddTag = () => {
    if (!newTag.trim() || !onUpdateClient) return;
    const existingTags = client.tags || [];
    if (!existingTags.includes(newTag.trim())) {
      onUpdateClient({
        id: client.id,
        tags: [...existingTags, newTag.trim()]
      });
    }
    setNewTag('');
    setIsAddingTag(false);
  };

  // Remove Tag
  const handleRemoveTag = (tagToRemove: string) => {
    if (!onUpdateClient) return;
    onUpdateClient({
      id: client.id,
      tags: (client.tags || []).filter(t => t !== tagToRemove)
    });
  };

  // Add Note
  const handleAddNote = () => {
    if (!newNote.trim() || !onUpdateClient) return;
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const noteText = `[${dateStr}] ${newNote.trim()}`;
    onUpdateClient({
      id: client.id,
      notes: [noteText, ...(client.notes || [])]
    });
    setNewNote('');
  };

  // Save Measurements
  const handleSaveMeasurements = () => {
    if (!onUpdateClient) return;
    onUpdateClient({
      id: client.id,
      measurements: measurementsForm
    });
    setIsEditingMeasurements(false);
  };

  // Sample photo comparison
  const photoPair = client.progressPhotos?.[0] || {
    beforeUrl: getProgressPhotoPlaceholderDataUri('DAY 1', 'Day 1'),
    beforeDate: 'Day 1',
    currentUrl: getProgressPhotoPlaceholderDataUri('TODAY', 'Today'),
    currentDate: 'Today'
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Unified Drawer Workspace */}
      <div className="relative w-full max-w-full md:max-w-xl h-full bg-[#0b0b0b] border-l border-white/[0.07] shadow-2xl flex flex-col overflow-y-auto pb-[env(safe-area-inset-bottom)] animate-fade-rise custom-scrollbar">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/10 text-white/60 hover:text-white z-10"
        >
          <X size={16} />
        </button>

        {/* ─── 1. HEADER SECTION ────────────────────────────────────────────── */}
        <div className="px-6 md:px-8 pt-8 pb-6 border-b border-white/[0.07]">
          <div className="flex items-start gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10 text-white font-semibold text-xl shrink-0">
              {client.fullName.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold text-white truncate">{client.fullName}</h2>
                <span className={`text-[10px] px-2 py-0.5 rounded-md font-medium border shrink-0 ${
                  client.status === 'Active' 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-white/5 text-white/50 border-white/10'
                }`}>
                  {client.status}
                </span>
              </div>
              <p className="text-xs text-white/40 font-mono mt-0.5">{client.email} • {client.phone || 'No phone'}</p>
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap gap-2 mt-4">
            <button 
              onClick={onGenerateWorkout}
              className="flex-1 py-2 rounded-lg bg-[#d5f602] text-black text-xs font-semibold hover:bg-[#e2fa36] transition-colors flex justify-center items-center gap-1.5 cursor-pointer"
            >
              <Dumbbell size={14} /> Workout
            </button>
            <button 
              onClick={onOpenNutritionModal}
              className="flex-1 py-2 rounded-lg bg-white/10 text-white text-xs font-medium hover:bg-white/15 transition-colors flex justify-center items-center gap-1.5 cursor-pointer"
            >
              <Utensils size={14} /> Nutrition
            </button>
            <button 
              onClick={onEdit}
              className="py-2 px-3 rounded-lg bg-white/5 border border-white/10 text-xs font-medium hover:bg-white/10 text-white/70 hover:text-white transition-colors flex justify-center items-center gap-1.5"
            >
              <Edit3 size={14} /> Edit
            </button>
          </div>
        </div>

        {/* ─── WORKSPACE BODY ───────────────────────────────────────────────── */}
        <div className="p-6 md:p-8 space-y-6 flex-1 font-inter">

          {/* ─── 2. AI COACH ASSISTANT (Single Recommendation) ────────────────── */}
          {client.aiRecommendation && (
            <div className="p-4 rounded-xl bg-gradient-to-br from-[#d5f602]/10 via-[#0b0b0b] to-[#0b0b0b] border border-[#d5f602]/30 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#d5f602]/20 flex items-center justify-center text-[#d5f602] shrink-0 mt-0.5">
                <Sparkles size={14} />
              </div>
              <div className="flex-1">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-[#d5f602]">AI Assistant Insight</span>
                <p className="text-xs text-white/90 mt-1 leading-relaxed">{client.aiRecommendation}</p>
              </div>
            </div>
          )}

          {/* ─── 3. CLIENT TAGS ───────────────────────────────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-white/40 uppercase tracking-wider flex items-center gap-1.5">
                <Tag size={12} /> Tags
              </span>
              <button 
                onClick={() => setIsAddingTag(!isAddingTag)}
                className="text-[11px] text-[#d5f602] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus size={11} /> Add Tag
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(client.tags || ['VIP', 'Online']).map(tag => (
                <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-white/5 text-white/80 border border-white/10">
                  {tag}
                  <button onClick={() => handleRemoveTag(tag)} className="text-white/30 hover:text-white/80">
                    <X size={10} />
                  </button>
                </span>
              ))}
              {isAddingTag && (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    autoFocus
                    value={newTag}
                    onChange={e => setNewTag(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddTag()}
                    placeholder="Tag name..."
                    className="px-2 py-0.5 rounded-md bg-[#101010] border border-[#d5f602]/50 text-white text-[11px] focus:outline-none w-24"
                  />
                  <button onClick={handleAddTag} className="px-2 py-0.5 rounded-md bg-[#d5f602] text-black text-[11px] font-semibold">
                    Add
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ─── 4. PROGRAM & NUTRITION MANAGEMENT ────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Current Program Card */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] text-white/40 uppercase tracking-wider font-medium flex items-center gap-1">
                    <Dumbbell size={12} /> Active Program
                  </span>
                  <span className="text-[10px] text-emerald-400 font-mono">Assigned</span>
                </div>
                <h4 className="text-xs font-semibold text-white truncate">
                  {client.currentProgram?.name || 'No Program Assigned'}
                </h4>
                {client.currentProgram?.assignedAt && (
                  <p className="text-[10px] text-white/40 mt-1 font-mono">Since {client.currentProgram.assignedAt}</p>
                )}
              </div>
              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/[0.05]">
                <button
                  onClick={onGenerateWorkout}
                  className="text-[11px] text-[#d5f602] font-medium hover:underline flex items-center gap-1 cursor-pointer"
                >
                  Replace Program →
                </button>
              </div>
            </div>

            {/* Current Nutrition Card */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] text-white/40 uppercase tracking-wider font-medium flex items-center gap-1">
                    <Utensils size={12} /> Nutrition Plan
                  </span>
                  <span className="text-[10px] text-[#d5f602] font-mono">{client.currentNutrition?.calories || 2000} kcal</span>
                </div>
                <h4 className="text-xs font-semibold text-white truncate">
                  {client.currentNutrition?.name || 'Macro Targets'}
                </h4>
                <div className="flex items-center gap-2 text-[10px] text-white/60 font-mono mt-2">
                  <span>P: {client.currentNutrition?.protein || 160}g</span>
                  <span>•</span>
                  <span>C: {client.currentNutrition?.carbs || 200}g</span>
                  <span>•</span>
                  <span>F: {client.currentNutrition?.fats || 60}g</span>
                </div>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/[0.05]">
                <button
                  onClick={onOpenNutritionModal}
                  className="text-[11px] text-[#d5f602] font-medium hover:underline cursor-pointer"
                >
                  Edit Macros →
                </button>
              </div>
            </div>
          </div>

          {/* ─── 5. PROGRESS TRACKING & COMPLIANCE ───────────────────────────── */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/40 uppercase tracking-wider flex items-center gap-1.5">
                <Activity size={12} /> Weight Progress & Compliance
              </span>
              <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={12} /> {client.workoutCompliance || 88}% Compliance
              </span>
            </div>

            {/* Recharts Chart */}
            <div className="h-44 w-full bg-white/[0.03] rounded-xl border border-white/[0.07] p-3 pt-5">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={client.progressHistory}>
                  <defs>
                    <linearGradient id="drawerColorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d5f602" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#d5f602" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" hide />
                  <YAxis domain={['dataMin - 5', 'dataMax + 5']} hide />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '8px', 
                      border: '1px solid rgba(255,255,255,0.1)', 
                      background: '#0b0b0b', 
                      fontSize: '11px',
                      color: '#fff',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                    }}
                    itemStyle={{ color: '#d5f602' }}
                    labelStyle={{ color: 'rgba(255,255,255,0.5)' }}
                  />
                  <Area type="monotone" dataKey="weight" stroke="#d5f602" strokeWidth={2} fillOpacity={1} fill="url(#drawerColorWeight)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ─── 6. PROGRESS PHOTOS COMPARISON SLIDER ────────────────────────── */}
          <div className="space-y-3">
            <span className="text-xs font-medium text-white/40 uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal size={12} /> Progress Photos (Before / Current)
            </span>
            
            <div className="relative h-60 w-full rounded-xl overflow-hidden bg-[#101010] border border-white/[0.07] select-none group">
              {/* After Photo (Base) */}
              <img
                src={photoPair.currentUrl}
                alt="Current"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <span className="absolute top-3 right-3 z-10 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                {photoPair.currentDate}
              </span>

              {/* Before Photo (Clipped) */}
              <div 
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${sliderPosition}%` }}
              >
                <img
                  src={photoPair.beforeUrl}
                  alt="Before"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ width: '100%', maxWidth: 'none' }}
                />
                <span className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                  {photoPair.beforeDate}
                </span>
              </div>

              {/* Draggable Divider Line */}
              <div 
                className="absolute inset-y-0 w-0.5 bg-[#d5f602] cursor-ew-resize z-20"
                style={{ left: `${sliderPosition}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#d5f602] text-black flex items-center justify-center shadow-lg">
                  <SlidersHorizontal size={12} />
                </div>
              </div>

              {/* Interactive Range Input Overlay */}
              <input
                type="range"
                min="0"
                max="100"
                value={sliderPosition}
                onChange={(e) => setSliderPosition(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
              />
            </div>
            <p className="text-[10px] text-white/30 text-center">Drag slider to compare transformation</p>
          </div>

          {/* ─── 7. BODY MEASUREMENTS GRID ───────────────────────────────────── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/40 uppercase tracking-wider flex items-center gap-1.5">
                <Flame size={12} /> Body Measurements (inches)
              </span>
              <button
                onClick={() => {
                  if (isEditingMeasurements) handleSaveMeasurements();
                  else setIsEditingMeasurements(true);
                }}
                className="text-[11px] text-[#d5f602] hover:underline cursor-pointer"
              >
                {isEditingMeasurements ? 'Save Measurements' : 'Edit Measurements'}
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {[
                { label: 'Waist', key: 'waist', val: client.measurements?.waist || 28 },
                { label: 'Chest', key: 'chest', val: client.measurements?.chest || 36 },
                { label: 'Arms', key: 'arms', val: client.measurements?.arms || 13 },
                { label: 'Legs', key: 'legs', val: client.measurements?.legs || 22 },
                { label: 'Neck', key: 'neck', val: client.measurements?.neck || 14 },
              ].map(m => (
                <div key={m.key} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-center">
                  <span className="text-[10px] text-white/40 block mb-1 font-medium">{m.label}</span>
                  {isEditingMeasurements ? (
                    <input
                      type="number"
                      step="0.5"
                      value={measurementsForm[m.key as keyof typeof measurementsForm]}
                      onChange={e => setMeasurementsForm({ ...measurementsForm, [m.key]: Number(e.target.value) })}
                      className="w-full text-center bg-[#101010] text-white text-xs font-mono rounded px-1 border border-white/20 focus:outline-none"
                    />
                  ) : (
                    <span className="text-xs font-mono font-semibold text-white">{m.val}"</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ─── 8. PRIVATE COACH NOTES ───────────────────────────────────────── */}
          <div className="space-y-3 pt-2">
            <span className="text-xs font-medium text-white/40 uppercase tracking-wider flex items-center gap-1.5">
              <CalendarDays size={12} /> Private Coach Notes
            </span>

            {/* Quick Add Note Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddNote()}
                placeholder="Log quick observation..."
                className="flex-1 px-3 py-2 rounded-lg bg-[#101010] border border-white/[0.07] focus:outline-none focus:border-[#d5f602]/50 text-white placeholder-white/25 text-xs transition-colors"
              />
              <button
                onClick={handleAddNote}
                className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium transition-colors"
              >
                Log
              </button>
            </div>

            {/* Notes List */}
            <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
              {client.notes.map((note, index) => (
                <div key={index} className="bg-white/[0.03] rounded-lg p-3 border border-white/[0.07] text-xs text-white/80 leading-relaxed">
                  {note}
                </div>
              ))}
              {client.notes.length === 0 && (
                <div className="text-xs text-white/30 italic">No notes logged yet.</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
