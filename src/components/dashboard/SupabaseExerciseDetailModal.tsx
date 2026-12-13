import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Youtube, Dumbbell, Target, RefreshCw, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

export interface SupabaseExercise {
  id: string;
  name: string;
  body_part: string;
  equipment: string;
  image_url: string;
  created_at?: string;
}

interface SupabaseExerciseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise: SupabaseExercise | null;
  onSwitchExercise: (exercise: SupabaseExercise) => void;
}

export default function SupabaseExerciseDetailModal({ isOpen, onClose, exercise, onSwitchExercise }: SupabaseExerciseDetailModalProps) {
  const [isClosing, setIsClosing] = useState(false);
  const [visible, setVisible] = useState(false);
  const [alternatives, setAlternatives] = useState<SupabaseExercise[]>([]);
  const [loadingAlts, setLoadingAlts] = useState(false);

  // Manage visibility for exit animation
  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      setIsClosing(false);
    } else if (visible) {
      setIsClosing(true);
      const timer = setTimeout(() => {
        setVisible(false);
      }, 300); // 300ms matches the duration-300 class
      return () => clearTimeout(timer);
    }
  }, [isOpen, visible]);

  // Fetch alternatives when exercise changes
  useEffect(() => {
    async function fetchAlternatives() {
      if (!exercise) return;
      setLoadingAlts(true);
      try {
        const { data, error } = await supabase
          .from('exercises')
          .select('*')
          .eq('body_part', exercise.body_part)
          .neq('id', exercise.id)
          .limit(4);
          
        if (error) throw error;
        setAlternatives(data || []);
      } catch (err) {
        console.error('Error fetching alternatives:', err);
      } finally {
        setLoadingAlts(false);
      }
    }

    if (isOpen && exercise) {
      fetchAlternatives();
    }
  }, [exercise, isOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background scrolling when modal is visible
  useEffect(() => {
    if (visible) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [visible]);

  if (!visible || !exercise) return null;

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + ' exercise')}`;

  return createPortal(
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 duration-300 ${isClosing ? 'animate-out fade-out opacity-0' : 'animate-in fade-in'}`}>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className={`relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col duration-300 ${isClosing ? 'animate-out zoom-out-95 scale-95 opacity-0' : 'animate-in zoom-in-95'}`}>
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/20 hover:bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center text-white transition-colors"
        >
          <X size={20} />
        </button>

        {/* Image Header Area */}
        <div className="relative w-full aspect-[4/3] sm:aspect-video bg-white dark:bg-white flex-shrink-0 flex items-center justify-center overflow-hidden">
          {exercise.image_url ? (
            <img
              key={exercise.image_url}
              src={exercise.image_url}
              alt={exercise.name}
              className="w-full h-full object-contain mix-blend-multiply filter contrast-105"
            />
          ) : (
            <Dumbbell size={64} className="text-gray-300" />
          )}
          
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
          
          {/* Title overlay */}
          <div className="absolute bottom-6 left-6 right-6">
            <h2 className="font-instrument text-3xl sm:text-4xl text-white mb-2 shadow-sm animate-in slide-in-from-bottom-4 duration-500 delay-100">
              {exercise.name}
            </h2>
            <div className="flex flex-wrap gap-2 animate-in fade-in duration-500 delay-200">
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md text-white text-xs font-semibold uppercase tracking-wider rounded-lg border border-white/10">
                {exercise.body_part}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 font-inter">
          
          {/* Key Meta Info & YouTube Link */}
          <div className="flex flex-wrap items-center justify-between gap-6 mb-8 pb-8 border-b border-black/10 dark:border-white/10 animate-in slide-in-from-bottom-4 duration-500 delay-150 fill-mode-both">
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-[#111111] flex items-center justify-center text-gray-900 dark:text-white border border-black/5 dark:border-white/5">
                  <Target size={18} />
                </div>
                <div>
                  <p className="text-xs text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider font-semibold">Primary Muscle</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{exercise.body_part}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-[#111111] flex items-center justify-center text-gray-900 dark:text-white border border-black/5 dark:border-white/5">
                  <Dumbbell size={18} />
                </div>
                <div>
                  <p className="text-xs text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider font-semibold">Equipment</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{exercise.equipment}</p>
                </div>
              </div>
            </div>

            <a
              href={youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-medium transition-colors shadow-sm shadow-red-500/20"
            >
              <Youtube size={18} />
              Watch Tutorial
            </a>
          </div>

          {/* Instructions */}
          <div className="mb-8 animate-in slide-in-from-bottom-4 duration-500 delay-300 fill-mode-both">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">How to Train</h3>
            <div className="flex flex-col gap-4">
              <div className="flex gap-4">
                <div className="w-6 h-6 rounded-full bg-[#000000] dark:bg-white text-white dark:text-black flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  1
                </div>
                <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                  <strong>Setup:</strong> Select the appropriate {exercise.equipment.toLowerCase()} and position yourself safely. Ensure your posture is stable and aligned.
                </p>
              </div>
              <div className="flex gap-4">
                <div className="w-6 h-6 rounded-full bg-[#000000] dark:bg-white text-white dark:text-black flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  2
                </div>
                <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                  <strong>Execution:</strong> Initiate the movement targeting the {exercise.body_part.toLowerCase()}. Focus on a smooth, controlled motion rather than momentum.
                </p>
              </div>
              <div className="flex gap-4">
                <div className="w-6 h-6 rounded-full bg-[#000000] dark:bg-white text-white dark:text-black flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  3
                </div>
                <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                  <strong>Tempo & Breathing:</strong> Exhale on the exertion (concentric phase) and inhale on the return (eccentric phase). Aim for a 2-second lift and 3-second lower.
                </p>
              </div>
            </div>
          </div>

          {/* Alternatives */}
          <div className="animate-in slide-in-from-bottom-4 duration-500 delay-500 fill-mode-both">
            <div className="flex items-center gap-2 mb-4">
              <RefreshCw size={18} className="text-gray-900 dark:text-white" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Alternative Exercises</h3>
            </div>
            <p className="text-xs text-[#6F6F6F] dark:text-gray-400 mb-4">
              Don't have the equipment or prefer a different movement? Try these {exercise.body_part.toLowerCase()} alternatives:
            </p>
            
            {loadingAlts ? (
              <div className="flex items-center gap-2 text-gray-500">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Finding alternatives...</span>
              </div>
            ) : alternatives.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {alternatives.map((alt) => (
                  <button
                    key={alt.id}
                    onClick={() => onSwitchExercise(alt)}
                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-[#111111] border border-black/5 dark:border-white/5 rounded-xl text-left transition-all hover:bg-gray-100 hover:-translate-y-0.5 dark:hover:bg-[#1a1a1a] cursor-pointer shadow-sm hover:shadow-md border-black/10 dark:border-white/10"
                  >
                    <div className="w-12 h-12 rounded-lg bg-white overflow-hidden flex-shrink-0 p-1 border border-gray-100 dark:border-white/10">
                      {alt.image_url ? (
                        <img src={alt.image_url} alt={alt.name} className="w-full h-full object-contain mix-blend-multiply filter contrast-105" />
                      ) : (
                        <Dumbbell size={20} className="w-full h-full text-gray-300 p-2" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{alt.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{alt.equipment}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">No alternative exercises found.</p>
            )}
          </div>

        </div>
      </div>
    </div>,
    document.body
  );
}
