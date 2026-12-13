import React, { useState, useRef, useCallback } from 'react';
import { Sparkles, FileText, QrCode, Dumbbell, Users, Utensils } from 'lucide-react';

type TabId = 'ai' | 'builder' | 'clients' | 'nutrition' | 'pdf';

interface TabItem {
  id: TabId;
  label: string;
  title: string;
  desc: string;
  icon: React.ElementType;
}

const tabs: TabItem[] = [
  {
    id: 'ai',
    label: 'AI Generator',
    title: 'AI Workout Generator',
    desc: 'Create a structured starting workout from the client’s goal, training experience, schedule, and available equipment.',
    icon: Sparkles,
  },
  {
    id: 'builder',
    label: 'Workout Builder',
    title: 'Manual Workout Builder',
    desc: 'Full control to edit, reorder, add, or replace exercises, sets, reps, and target effort (RPE).',
    icon: Dumbbell,
  },
  {
    id: 'clients',
    label: 'Client Workspace',
    title: 'Client Profiles & Intake',
    desc: 'Keep client goals, training schedules, equipment preferences, and movement restrictions organized in one place.',
    icon: Users,
  },
  {
    id: 'nutrition',
    label: 'Nutrition Planner',
    title: 'Integrated Nutrition Planning',
    desc: 'Plan daily calorie targets, macro splits, and nutrition guidelines alongside client workout programs.',
    icon: Utensils,
  },
  {
    id: 'pdf',
    label: 'PDF Export',
    title: 'Professional PDF Delivery',
    desc: 'Export clear client PDFs with your coach name, structured workout tables, and scannable exercise video QR codes.',
    icon: FileText,
  },
];

export default function ProductShowcase() {
  const [activeTab, setActiveTab] = useState<TabId>('ai');
  const tabListRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      const tabIds = tabs.map((t) => t.id);
      const currentIndex = tabIds.indexOf(activeTab);
      let newIndex = currentIndex;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        newIndex = (currentIndex + 1) % tabIds.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        newIndex = (currentIndex - 1 + tabIds.length) % tabIds.length;
      } else if (e.key === 'Home') {
        e.preventDefault();
        newIndex = 0;
      } else if (e.key === 'End') {
        e.preventDefault();
        newIndex = tabIds.length - 1;
      }

      if (newIndex !== currentIndex) {
        setActiveTab(tabIds[newIndex]);
        const tabEl = tabListRef.current?.querySelector(
          `[data-tab="${tabIds[newIndex]}"]`
        ) as HTMLElement;
        tabEl?.focus();
      }
    },
    [activeTab]
  );

  const activeData = tabs.find((t) => t.id === activeTab)!;

  return (
    <section className="landing-section" id="product">
      <div className="landing-container">
        <div className="landing-section-header">
          <div className="landing-eyebrow">PRODUCT IN ACTION</div>
          <h2 className="landing-headline">SEE QORE IN WORKFLOW</h2>
          <p className="landing-subtext">
            Explore how QORE simplifies every phase of program creation and client delivery.
          </p>
        </div>

        {/* Tab List */}
        <div
          ref={tabListRef}
          className="showcase-tabs"
          role="tablist"
          aria-label="Product workflow showcase"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              data-tab={t.id}
              id={`showcase-tab-${t.id}`}
              aria-selected={activeTab === t.id}
              aria-controls={`showcase-panel-${t.id}`}
              tabIndex={activeTab === t.id ? 0 : -1}
              onClick={() => setActiveTab(t.id)}
              onKeyDown={handleKeyDown}
              className="showcase-tab-btn"
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Active Tab Panel */}
        <div
          role="tabpanel"
          id={`showcase-panel-${activeData.id}`}
          aria-labelledby={`showcase-tab-${activeData.id}`}
          className="showcase-panel"
        >
          {/* Copy Column */}
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--q-font-mono)', fontSize: '0.72rem', color: 'var(--q-acid)', marginBottom: '0.75rem', fontWeight: 700 }}>
              <activeData.icon size={14} /> FEATURE WORKFLOW
            </div>
            <h3 style={{ fontFamily: 'var(--q-font-display)', fontSize: '2.5rem', color: '#FFF', margin: '0 0 1rem', textTransform: 'uppercase' }}>
              {activeData.title}
            </h3>
            <p style={{ fontSize: '1rem', color: 'var(--q-gray-light)', lineHeight: '1.6', margin: '0 0 1.5rem' }}>
              {activeData.desc}
            </p>
          </div>

          {/* Authentic UI Preview Frame */}
          <div className="showcase-preview-frame">
            {activeTab === 'ai' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div>
                    <span className="font-mono" style={{ fontSize: '0.65rem', color: 'var(--q-gray)' }}>GENERATION PARAMETERS</span>
                    <h4 style={{ color: '#FFF', fontSize: '0.92rem', margin: 0 }}>Strength &amp; Muscle · 4 Days/Wk</h4>
                  </div>
                  <span style={{ fontSize: '0.68rem', color: 'var(--q-acid)', fontFamily: 'var(--q-font-mono)', background: 'var(--q-acid-dim)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                    Commercial Gym
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.82rem', color: '#FFF', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Barbell Back Squat</span>
                    <span style={{ color: 'var(--q-acid)', fontFamily: 'var(--q-font-mono)' }}>4 × 6–8 · RPE 7</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.82rem', color: '#FFF', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Romanian Deadlift</span>
                    <span style={{ color: 'var(--q-acid)', fontFamily: 'var(--q-font-mono)' }}>3 × 8–10 · RPE 7</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'builder' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <h4 style={{ color: '#FFF', fontSize: '0.92rem', margin: 0 }}>Workout Builder Workspace</h4>
                  <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--q-gray)' }}>3 Exercises</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <div style={{ background: 'rgba(255,255,255,0.04)', padding: '0.65rem 0.85rem', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.82rem', color: '#FFF', fontWeight: 600 }}>⠿ Back Squat</span>
                    <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--q-gray)' }}>4 SETS × 8 REPS</span>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.04)', padding: '0.65rem 0.85rem', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.82rem', color: '#FFF', fontWeight: 600 }}>⠿ Romanian Deadlift</span>
                    <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--q-gray)' }}>3 SETS × 10 REPS</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'clients' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <h4 style={{ color: '#FFF', fontSize: '0.92rem', margin: 0 }}>Client Profile: Jordan Lee</h4>
                  <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--q-acid)' }}>ACTIVE</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.8rem' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--q-gray)', display: 'block', fontSize: '0.65rem' }}>GOAL</span>
                    <strong style={{ color: '#FFF' }}>Hypertrophy &amp; Strength</strong>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--q-gray)', display: 'block', fontSize: '0.65rem' }}>EQUIPMENT</span>
                    <strong style={{ color: '#FFF' }}>Commercial Gym</strong>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'nutrition' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <h4 style={{ color: '#FFF', fontSize: '0.92rem', margin: 0 }}>Daily Nutrition Targets</h4>
                  <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--q-acid)' }}>2,400 KCAL</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', textAlign: 'center' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--q-gray)', fontSize: '0.65rem', display: 'block' }}>PROTEIN</span>
                    <strong style={{ color: '#FFF', fontSize: '0.9rem' }}>180g</strong>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--q-gray)', fontSize: '0.65rem', display: 'block' }}>CARBS</span>
                    <strong style={{ color: '#FFF', fontSize: '0.9rem' }}>260g</strong>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.6rem', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--q-gray)', fontSize: '0.65rem', display: 'block' }}>FATS</span>
                    <strong style={{ color: '#FFF', fontSize: '0.9rem' }}>65g</strong>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'pdf' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <h4 style={{ color: '#FFF', fontSize: '0.92rem', margin: 0 }}>Branded PDF Preview</h4>
                  <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--q-acid)' }}>READY TO PRINT</span>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <strong style={{ color: '#FFF', fontSize: '0.82rem', display: 'block' }}>Exercise Video QR Links</strong>
                    <span style={{ fontSize: '0.72rem', color: 'var(--q-gray)' }}>Scan to open form tutorials</span>
                  </div>
                  <span className="qr-pill"><QrCode size={12} /> QR ENCODED</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
