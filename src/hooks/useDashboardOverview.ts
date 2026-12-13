import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '../lib/supabaseClient';

export interface DashboardClientItem {
  id: string;
  fullName: string;
  email: string;
  goal?: string;
  status?: string;
  currentProgram?: { name: string; status?: string; assignedAt?: string };
  createdAt?: string;
}

export interface DashboardPlanItem {
  id: string;
  clientName: string;
  goal: string;
  totalExercises: number;
  totalSets: number;
  score: number | null;
  createdAt: string;
}

export interface DashboardOverviewData {
  userDisplayName: string;
  clients: DashboardClientItem[];
  workoutPlans: DashboardPlanItem[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useDashboardOverview(): DashboardOverviewData {
  const { user } = useAuth();
  const [clients, setClients] = useState<DashboardClientItem[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<DashboardPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const userDisplayName =
    user?.user_metadata?.full_name?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    '';

  const fetchData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Parallel fetch for clients and workout plans
      const [clientsRes, plansRes] = await Promise.all([
        supabase
          .from('clients')
          .select('id, full_name, email, metadata, created_at')
          .eq('coach_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('workout_plans')
          .select('id, client_name, goal, exercises, total_exercises, total_sets, score, created_at')
          .eq('coach_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
      ]);

      if (clientsRes.error && clientsRes.error.code !== 'PGRST116') {
        console.warn('[useDashboardOverview] Clients query warning:', clientsRes.error.message);
      }

      if (plansRes.error && plansRes.error.code !== 'PGRST116') {
        console.warn('[useDashboardOverview] Plans query warning:', plansRes.error.message);
      }

      // Format clients
      const formattedClients: DashboardClientItem[] = (clientsRes.data || []).map((row) => ({
        id: row.id,
        fullName: row.full_name,
        email: row.email || '',
        goal: row.metadata?.goal,
        status: row.metadata?.status,
        currentProgram: row.metadata?.currentProgram,
        createdAt: row.created_at,
      }));

      // Format workout plans
      const formattedPlans: DashboardPlanItem[] = (plansRes.data || []).map((row) => ({
        id: row.id,
        clientName: row.client_name || 'Personal Plan',
        goal: row.goal || 'Custom Plan',
        totalExercises: Number(row.total_exercises ?? 0),
        totalSets: Number(row.total_sets ?? 0),
        score: row.score != null ? Number(row.score) : null,
        createdAt: row.created_at,
      }));

      setClients(formattedClients);
      setWorkoutPlans(formattedPlans);
    } catch (err: any) {
      setError(err?.message || 'Failed to load workspace data');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    userDisplayName,
    clients,
    workoutPlans,
    loading,
    error,
    refresh: fetchData,
  };
}
