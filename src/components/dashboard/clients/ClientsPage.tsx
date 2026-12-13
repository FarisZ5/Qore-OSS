import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Download, Trash2, Dumbbell, Sparkles, Edit2, BarChart3, ChevronDown, Utensils, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabaseClient';
import { useAuth } from '../../../hooks/useAuth';
import { seed12Clients } from '../../../lib/seedClients';
import ClientDataGrid from './ClientDataGrid';
import AddClientModal from './AddClientModal';
import ClientDetailDrawer from './ClientDetailDrawer';
import AssignNutritionModal from './AssignNutritionModal';
import { trackEvent } from '../../../lib/analytics';

export interface ClientNutritionPlan {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  waterTarget: string;
  foodPreferences?: string[];
  assignedAt?: string;
}

export interface ClientMeasurements {
  waist?: number;
  chest?: number;
  arms?: number;
  legs?: number;
  neck?: number;
  custom?: Record<string, number>;
}

export interface ClientProgressPhotoPair {
  beforeUrl: string;
  beforeDate: string;
  currentUrl: string;
  currentDate: string;
}

export interface Client {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  age: number;
  gender: string;
  currentWeight: number;
  previousWeight: number;
  targetWeight: number;
  bodyFatPercentage?: number;
  height?: number;
  goal: string;
  status: string;
  tags?: string[];
  currentProgram?: { id?: string; name: string; assignedAt: string; status: string };
  currentNutrition?: ClientNutritionPlan;
  measurements?: ClientMeasurements;
  progressPhotos?: ClientProgressPhotoPair[];
  workoutCompliance?: number;
  aiRecommendation?: string;
  progressHistory: { date: string; weight: number; bodyFat?: number }[];
  notes: string[];
  lastUpdated: string;
}

export type UnitSystem = 'imperial' | 'metric';
type StatusFilter = 'all' | 'active' | 'inactive' | 'attention' | 'needs_program' | 'needs_nutrition';
type GoalFilter = 'all' | 'cutting' | 'bulking' | 'recomp' | 'maintenance';
type SortOption = 'newest' | 'alphabetical' | 'compliance';

export default function ClientsPage() {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('imperial');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [goalFilter, setGoalFilter] = useState<GoalFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [rowSelection, setRowSelection] = useState({});

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Assign Nutrition Modal state
  const [nutritionClient, setNutritionClient] = useState<Client | null>(null);
  const [isNutritionModalOpen, setIsNutritionModalOpen] = useState(false);

  const navigate = useNavigate();

  // ─── Fetch Clients ────────────────────────────────────────────────────────

  const fetchClients = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Map from DB schema to UI schema
      const formattedClients: Client[] = (data || []).map(row => ({
        id: row.id,
        fullName: row.full_name,
        email: row.email || '',
        ...row.metadata
      }));

      setClients(formattedClients);
    } catch (err) {
      console.error('Error fetching clients:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [user]);

  // ─── Derived Metrics ─────────────────────────────────────────────────────

  const metrics = useMemo(() => {
    const total = clients.length;
    const active = clients.filter(c => c.status === 'Active').length;
    const needsAttention = clients.filter(c => {
      if (!c.lastUpdated) return false;
      const diffMs = Math.abs(new Date().getTime() - new Date(c.lastUpdated).getTime());
      return Math.floor(diffMs / (1000 * 60 * 60 * 24)) > 14;
    }).length;
    const needsProgram = clients.filter(c => !c.currentProgram).length;
    const needsNutrition = clients.filter(c => !c.currentNutrition).length;

    return { total, active, needsAttention, needsProgram, needsNutrition };
  }, [clients]);

  // ─── Filter & Search Pipeline ─────────────────────────────────────────────

  const filteredClients = useMemo(() => {
    let result = [...clients];

    // Status filter
    if (statusFilter === 'active') result = result.filter(c => c.status === 'Active');
    else if (statusFilter === 'inactive') result = result.filter(c => c.status !== 'Active');
    else if (statusFilter === 'attention') {
      result = result.filter(c => {
        if (!c.lastUpdated) return true;
        const diffMs = Math.abs(new Date().getTime() - new Date(c.lastUpdated).getTime());
        return Math.floor(diffMs / (1000 * 60 * 60 * 24)) > 14;
      });
    } else if (statusFilter === 'needs_program') {
      result = result.filter(c => !c.currentProgram);
    } else if (statusFilter === 'needs_nutrition') {
      result = result.filter(c => !c.currentNutrition);
    }

    // Goal filter
    if (goalFilter !== 'all') {
      result = result.filter(c => c.goal?.toLowerCase() === goalFilter);
    }

    // Search filter (Name, Email, Goal, Tags, Program Name)
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(c =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.goal?.toLowerCase().includes(q) ||
        (c.tags || []).some(t => t.toLowerCase().includes(q)) ||
        c.currentProgram?.name.toLowerCase().includes(q)
      );
    }

    // Sorting
    if (sortBy === 'alphabetical') {
      result.sort((a, b) => a.fullName.localeCompare(b.fullName));
    } else if (sortBy === 'compliance') {
      result.sort((a, b) => (b.workoutCompliance || 0) - (a.workoutCompliance || 0));
    }
    // Default 'newest' remains array creation order

    return result;
  }, [clients, statusFilter, goalFilter, searchQuery, sortBy]);

  // ─── Add / Edit / Update Client ──────────────────────────────────────────

  const handleAddClient = async (clientData: any) => {
    if (!user) return;

    const { fullName, email, ...metadata } = clientData;
    metadata.status = 'Active';
    metadata.lastUpdated = new Date().toISOString().split('T')[0];
    metadata.progressHistory = [{ date: metadata.lastUpdated, weight: metadata.currentWeight }];
    metadata.notes = [];
    metadata.tags = metadata.tags || ['New Client'];

    const { data, error } = await supabase
      .from('clients')
      .insert({
        coach_id: user.id,
        full_name: fullName,
        email: email,
        metadata: metadata
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to add client:', error);
      alert(error.message.includes('client_limit_reached')
        ? 'You have reached the active-client limit for your current plan. Upgrade to add another client.'
        : 'The client could not be added. Please try again.');
      return;
    }

    const newClient: Client = {
      id: data.id,
      fullName: data.full_name,
      email: data.email,
      ...data.metadata
    };

    setClients([newClient, ...clients]);
    trackEvent('first_client_created', { is_first: clients.length === 0 });
  };

  const handleUpdateClient = async (clientData: any) => {
    if (!user) return;

    const { id, fullName, email, ...metadata } = clientData;
    const existingClient = clients.find(c => c.id === id);
    if (existingClient) {
      metadata.progressHistory = metadata.progressHistory || existingClient.progressHistory;
      metadata.notes = metadata.notes || existingClient.notes;
      metadata.status = metadata.status || existingClient.status;
      metadata.lastUpdated = new Date().toISOString().split('T')[0];
    }

    const { error } = await supabase
      .from('clients')
      .update({
        full_name: fullName || existingClient?.fullName,
        email: email || existingClient?.email,
        metadata: metadata
      })
      .eq('id', id);

    if (error) {
      console.error('Failed to update client:', error);
      return;
    }

    setClients(prev => prev.map(c => c.id === id ? { ...c, ...clientData, metadata: { ...c, ...metadata } } as Client : c));
    if (selectedClient?.id === id) {
      setSelectedClient(prev => prev ? ({ ...prev, ...clientData }) : null);
    }
  };

  // Quick Partial Update Handler (from Drawer, e.g. Tags, Notes, Measurements)
  const handlePartialUpdateClient = async (updatedFields: Partial<Client> & { id: string }) => {
    const { id, ...fields } = updatedFields;
    const target = clients.find(c => c.id === id);
    if (!target) return;

    const merged = { ...target, ...fields, lastUpdated: new Date().toISOString().split('T')[0] };
    const { id: _, fullName, email, ...metadata } = merged;

    setClients(prev => prev.map(c => c.id === id ? merged : c));
    if (selectedClient?.id === id) setSelectedClient(merged);

    await supabase
      .from('clients')
      .update({ metadata })
      .eq('id', id);
  };

  // Save Nutrition Plan
  const handleSaveNutritionPlan = async (plan: ClientNutritionPlan) => {
    if (!nutritionClient) return;
    await handlePartialUpdateClient({
      id: nutritionClient.id,
      currentNutrition: plan
    });
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setIsAddModalOpen(true);
  };

  const handleGenerateWorkout = (client: Client) => {
    navigate('/dashboard/builder', {
      state: {
        clientName: client.fullName,
        goal: client.goal
      }
    });
  };

  const handleDeleteSelected = async () => {
    const selectedIndexes = Object.keys(rowSelection).map(Number);
    const selectedIds = selectedIndexes.map(idx => filteredClients[idx]?.id).filter(Boolean);

    if (!confirm(`Are you sure you want to delete ${selectedIds.length} client(s)?`)) return;

    const { error } = await supabase
      .from('clients')
      .delete()
      .in('id', selectedIds);

    if (error) {
      console.error('Failed to delete clients:', error);
      return;
    }

    setClients(clients.filter(c => !selectedIds.includes(c.id)));
    setRowSelection({});
  };

  const handleSeedData = async () => {
    if (!user) return;
    try {
      setSeeding(true);
      await seed12Clients(user.id);
      await fetchClients();
    } catch (err) {
      alert('Error seeding data.');
    } finally {
      setSeeding(false);
    }
  };

  const selectedCount = Object.keys(rowSelection).length;
  const LBS_TO_KG = 0.45359237;

  return (
    <div className="relative w-full h-full flex flex-col pb-20 font-inter">

      {/* ─── WORKSPACE HEADER ──────────────────────────────────────────────── */}
      <div className="mb-6 flex-shrink-0 space-y-4">
        {/* Title Row */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Clients
            </h1>
            <p className="text-xs sm:text-sm text-white/50 font-light mt-0.5">
              Manage client rosters, programs, macros, and transformation progress.
            </p>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d5f602] text-black font-semibold text-xs hover:bg-[#e2fa36] transition-colors cursor-pointer shadow-sm shrink-0"
          >
            <Plus size={15} strokeWidth={2} />
            <span className="hidden sm:inline">Add Client</span>
          </button>
        </div>

        {/* Controls Row: Search, Multi-Filters, Unit Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Smart Search */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={14} />
            <input
              type="text"
              placeholder="Search name, goal, tags, program..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#0b0b0b] border border-white/[0.07] focus:outline-none focus:border-[#d5f602]/50 text-white placeholder-white/35 text-xs transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="appearance-none bg-[#0b0b0b] border border-white/[0.07] text-white text-xs rounded-lg px-3 py-2 pr-7 cursor-pointer focus:outline-none focus:border-white/20 transition-colors"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active ({metrics.active})</option>
                <option value="inactive">Inactive</option>
                <option value="attention">Needs Attention</option>
                <option value="needs_program">Needs Program ({metrics.needsProgram})</option>
                <option value="needs_nutrition">Needs Nutrition ({metrics.needsNutrition})</option>
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
            </div>

            {/* Goal Filter */}
            <div className="relative">
              <select
                value={goalFilter}
                onChange={(e) => setGoalFilter(e.target.value as GoalFilter)}
                className="appearance-none bg-[#0b0b0b] border border-white/[0.07] text-white text-xs rounded-lg px-3 py-2 pr-7 cursor-pointer focus:outline-none focus:border-white/20 transition-colors"
              >
                <option value="all">All Goals</option>
                <option value="cutting">Cutting / Weight Loss</option>
                <option value="bulking">Bulking / Muscle Gain</option>
                <option value="recomp">Recomp</option>
                <option value="maintenance">Maintenance</option>
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
            </div>

            {/* Sort Order */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="appearance-none bg-[#0b0b0b] border border-white/[0.07] text-white text-xs rounded-lg px-3 py-2 pr-7 cursor-pointer focus:outline-none focus:border-white/20 transition-colors"
              >
                <option value="newest">Sort: Newest</option>
                <option value="alphabetical">Sort: Alphabetical</option>
                <option value="compliance">Sort: Compliance</option>
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
            </div>

            {/* Unit Toggle */}
            <div className="flex items-center bg-[#0b0b0b] border border-white/[0.07] rounded-lg p-0.5 ml-auto sm:ml-0">
              <button
                onClick={() => setUnitSystem('imperial')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${unitSystem === 'imperial' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'
                  }`}
              >
                LBS
              </button>
              <button
                onClick={() => setUnitSystem('metric')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${unitSystem === 'metric' ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'
                  }`}
              >
                KG
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── SMART OVERVIEW (Compact Metrics Bar) ──────────────────────────── */}
      {!loading && clients.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-4 sm:gap-6 py-2.5 px-4 rounded-xl bg-[#0b0b0b] border border-white/[0.07] flex-shrink-0 text-xs">
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold font-mono text-white text-base">{metrics.total}</span>
            <span className="text-white/50">Total</span>
          </div>
          <div className="w-px h-4 bg-white/[0.07]" />
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold font-mono text-emerald-400 text-base">{metrics.active}</span>
            <span className="text-white/50">Active</span>
          </div>
          {metrics.needsProgram > 0 && (
            <>
              <div className="w-px h-4 bg-white/[0.07]" />
              <div className="flex items-baseline gap-1.5">
                <span className="font-bold font-mono text-amber-400 text-base">{metrics.needsProgram}</span>
                <span className="text-white/50">Needs Program</span>
              </div>
            </>
          )}
          {metrics.needsNutrition > 0 && (
            <>
              <div className="w-px h-4 bg-white/[0.07]" />
              <div className="flex items-baseline gap-1.5">
                <span className="font-bold font-mono text-sky-400 text-base">{metrics.needsNutrition}</span>
                <span className="text-white/50">Needs Nutrition</span>
              </div>
            </>
          )}
          {metrics.needsAttention > 0 && (
            <>
              <div className="w-px h-4 bg-white/[0.07]" />
              <div className="flex items-baseline gap-1.5">
                <span className="font-bold font-mono text-[#d5f602] text-base">{metrics.needsAttention}</span>
                <span className="text-white/50">Needs Attention</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── CONTENT AREA ──────────────────────────────────────────────────── */}
      {!loading && clients.length === 0 ? (
        /* Premium Empty State */
        <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-[#0b0b0b] p-10 sm:p-16">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6 text-white/60">
            <Dumbbell size={28} />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2 text-center">
            Build your coaching business.
          </h3>
          <p className="text-xs sm:text-sm text-white/50 text-center max-w-sm mb-8 font-light leading-relaxed">
            Create your first client and generate personalized workouts and nutrition plans in minutes.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-6 py-2.5 rounded-lg bg-[#d5f602] text-black font-semibold text-xs hover:bg-[#e2fa36] transition-colors cursor-pointer"
            >
              Add Client
            </button>
            <button
              onClick={handleSeedData}
              disabled={seeding}
              className="px-6 py-2.5 rounded-lg bg-white/10 border border-white/10 text-white font-medium text-xs hover:bg-white/15 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {seeding ? 'Generating...' : <><Sparkles size={14} /> Seed 12 Demo Clients</>}
            </button>
          </div>
        </div>
      ) : (
        /* Client Directory Area */
        <div className="flex-1 min-h-0">
          {loading ? (
            <div className="w-full h-64 flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-white/20 border-t-[#d5f602] rounded-full animate-spin"></div>
            </div>
          ) : (
            <>
              {/* Desktop: Data Grid */}
              <div className="hidden md:block h-full min-h-[500px]">
                <ClientDataGrid
                  data={filteredClients}
                  onDataChange={setClients}
                  onViewAnalytics={setSelectedClient}
                  onEdit={handleEdit}
                  onGenerateWorkout={handleGenerateWorkout}
                  onAssignNutrition={(c) => { setNutritionClient(c); setIsNutritionModalOpen(true); }}
                  searchQuery=""
                  unitSystem={unitSystem}
                  rowSelection={rowSelection}
                  setRowSelection={setRowSelection}
                />
              </div>

              {/* Mobile: Card List */}
              <div className="md:hidden space-y-2 overflow-y-auto">
                {filteredClients.map(client => {
                  const weightLabel = unitSystem === 'imperial' ? 'lbs' : 'kg';
                  const displayWeight = unitSystem === 'metric'
                    ? Math.round(client.currentWeight * LBS_TO_KG * 10) / 10
                    : client.currentWeight;

                  return (
                    <div
                      key={client.id}
                      onClick={() => setSelectedClient(client)}
                      className="group rounded-xl bg-[#0b0b0b] border border-white/[0.07] p-4 transition-colors hover:bg-[#151515] cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center border border-white/10 text-sm font-semibold text-white shrink-0">
                          {client.fullName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-white text-sm truncate">{client.fullName}</p>
                          <p className="text-[11px] text-white/40 truncate">{client.email}</p>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-medium border ${client.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-white/5 text-white/50 border-white/10'
                          }`}>
                          {client.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/[0.05] text-[11px] text-white/50 font-mono">
                        <span>{client.goal}</span>
                        <span>•</span>
                        <span>{displayWeight} {weightLabel}</span>
                        <span>•</span>
                        <span className="text-emerald-400">{client.workoutCompliance || 85}% Compliance</span>
                      </div>

                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/[0.05]">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleGenerateWorkout(client); }}
                          className="flex-1 py-1.5 rounded-lg bg-white/10 text-white text-[11px] font-medium flex justify-center items-center gap-1 hover:bg-white/15"
                        >
                          <Dumbbell size={12} /> Workout
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setNutritionClient(client); setIsNutritionModalOpen(true); }}
                          className="flex-1 py-1.5 rounded-lg bg-white/10 text-white text-[11px] font-medium flex justify-center items-center gap-1 hover:bg-white/15"
                        >
                          <Utensils size={12} /> Nutrition
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedClient(client); }}
                          className="flex-1 py-1.5 rounded-lg bg-[#d5f602] text-black text-[11px] font-semibold flex justify-center items-center gap-1"
                        >
                          Open Workspace
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── FLOATING BULK ACTION BAR ──────────────────────────────────────── */}
      {selectedCount > 0 && (
        <div className="fixed bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] md:w-auto max-w-lg md:max-w-none">
          <div className="bg-[#0b0b0b] border border-white/10 shadow-2xl rounded-xl p-2 px-4 flex items-center gap-3">
            <span className="text-white text-xs font-medium px-1 whitespace-nowrap">
              {selectedCount} selected
            </span>
            <div className="w-px h-4 bg-white/10" />
            <button onClick={handleDeleteSelected} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/20 transition-colors">
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </div>
      )}

      {/* ─── MODALS & DRAWERS ──────────────────────────────────────────────── */}
      <AddClientModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setTimeout(() => setEditingClient(null), 300);
        }}
        onAdd={handleAddClient}
        editingClient={editingClient}
        onUpdate={handleUpdateClient}
      />

      <ClientDetailDrawer
        client={selectedClient}
        isOpen={!!selectedClient}
        onClose={() => setSelectedClient(null)}
        onEdit={() => {
          const target = selectedClient;
          setSelectedClient(null);
          if (target) handleEdit(target);
        }}
        onGenerateWorkout={() => selectedClient && handleGenerateWorkout(selectedClient)}
        onOpenNutritionModal={() => {
          if (selectedClient) {
            setNutritionClient(selectedClient);
            setIsNutritionModalOpen(true);
          }
        }}
        onUpdateClient={handlePartialUpdateClient}
      />

      <AssignNutritionModal
        isOpen={isNutritionModalOpen}
        onClose={() => setIsNutritionModalOpen(false)}
        onSave={handleSaveNutritionPlan}
        initialPlan={nutritionClient?.currentNutrition}
        clientName={nutritionClient?.fullName || ''}
        clientGoal={nutritionClient?.goal}
        clientWeight={nutritionClient?.currentWeight}
      />
    </div>
  );
}
