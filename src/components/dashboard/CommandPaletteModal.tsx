import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  Users,
  Dumbbell,
  Library,
  UtensilsCrossed,
  Calculator,
  Settings,
  Sparkles,
  Zap,
  X,
  CreditCard,
  Plus,
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CommandPaletteModal({ isOpen, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const COMMAND_ITEMS = [
    {
      id: 'dash',
      title: 'Overview',
      subtitle: 'Dashboard home and recent activity',
      category: 'Workspace',
      icon: LayoutDashboard,
      path: '/dashboard',
    },
    {
      id: 'clients',
      title: 'Clients',
      subtitle: 'Manage client rosters and athlete profiles',
      category: 'Workspace',
      icon: Users,
      path: '/dashboard/clients',
    },
    {
      id: 'add-client',
      title: 'Add Client Profile',
      subtitle: 'Create a new athlete profile',
      category: 'Actions',
      icon: Plus,
      path: '/dashboard/clients',
    },
    {
      id: 'ai',
      title: 'AI Workout Generator',
      subtitle: 'Draft workout routines with Gemini AI',
      category: 'Create',
      icon: Sparkles,
      path: '/dashboard/ai-generator',
    },
    {
      id: 'new-workout',
      title: 'New Workout Plan',
      subtitle: 'Open the workout builder',
      category: 'Actions',
      icon: Plus,
      path: '/dashboard/builder',
    },
    {
      id: 'builder',
      title: 'Workout Builder',
      subtitle: 'Construct routines, sets, reps, and exercise notes',
      category: 'Create',
      icon: Dumbbell,
      path: '/dashboard/builder',
    },
    {
      id: 'library',
      title: 'Exercise Library',
      subtitle: 'Search exercise video database',
      category: 'Create',
      icon: Library,
      path: '/dashboard/library',
    },
    {
      id: 'nutrition',
      title: 'Nutrition Planner',
      subtitle: 'Design macro targets and diet guidelines',
      category: 'Create',
      icon: UtensilsCrossed,
      path: '/dashboard/nutrition',
    },
    {
      id: 'calculators',
      title: 'Fitness Calculators',
      subtitle: 'Compute 1RM, TDEE, macro splits, & Wilks score',
      category: 'Tools',
      icon: Calculator,
      path: '/dashboard/calculators',
    },
    {
      id: 'settings',
      title: 'Settings',
      subtitle: 'Account preferences and studio configuration',
      category: 'Account',
      icon: Settings,
      path: '/dashboard/settings',
    },
    {
      id: 'billing',
      title: 'Plans & Billing',
      subtitle: 'View subscription plans and billing details',
      category: 'Account',
      icon: CreditCard,
      path: '/dashboard/subscription',
    },
    {
      id: 'manage-sub',
      title: 'Manage Subscription',
      subtitle: 'Upgrade or manage active membership',
      category: 'Account',
      icon: Zap,
      path: '/dashboard/subscription',
    },
  ];

  const filteredItems = COMMAND_ITEMS.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-xl bg-[#0b0b0b] border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col relative text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-[#0b0b0b]">
          <Search size={16} className="text-white/40 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search..."
            className="w-full bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
            autoFocus
          />
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-white/10 text-white/40 hover:text-white transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[340px] overflow-y-auto p-2 space-y-0.5">
          {filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-white/40">
              No matching commands for "{query}"
            </div>
          ) : (
            filteredItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelect(item.path)}
                className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer group text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <item.icon size={15} className="text-white/45 group-hover:text-white transition-colors shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-white/40 truncate font-light">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-white/30 px-1.5 py-0.5 rounded bg-white/5 uppercase">
                  {item.category}
                </span>
              </button>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-white/10 bg-[#070707] flex items-center justify-between text-[11px] text-white/35 font-mono">
          <span>Search tools & navigation</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
