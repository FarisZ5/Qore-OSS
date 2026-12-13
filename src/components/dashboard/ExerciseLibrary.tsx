import React, { useState, useRef, useCallback } from 'react';
import { Search, Filter, Dumbbell, Loader2, Play } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useInfiniteQuery } from '@tanstack/react-query';
import SupabaseExerciseDetailModal from './SupabaseExerciseDetailModal';

// Type definition for the Supabase exercise row
interface SupabaseExercise {
  id: string;
  name: string;
  body_part: string;
  equipment: string;
  image_url: string;
  created_at: string;
}

export default function ExerciseLibrary() {

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<SupabaseExercise | null>(null);

  // Dual-filter state
  const [selectedBodyPart, setSelectedBodyPart] = useState<string>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('all');

  const fetchExercisesPage = async ({ pageParam = 0 }) => {
    let query = supabase
      .from('exercises')
      .select('*')
      .order('name', { ascending: true });

    if (searchQuery) {
      query = query.or(`name.ilike.%${searchQuery}%,body_part.ilike.%${searchQuery}%,equipment.ilike.%${searchQuery}%`);
    }
    if (selectedBodyPart !== 'all') {
      query = query.ilike('body_part', `%${selectedBodyPart}%`);
    }
    if (selectedEquipment !== 'all') {
      query = query.eq('equipment', selectedEquipment);
    }

    const from = pageParam * 20;
    const to = from + 19;
    query = query.range(from, to);

    const { data, error } = await query;
    if (error) throw error;
    return data as SupabaseExercise[];
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['exercises', searchQuery, selectedBodyPart, selectedEquipment],
    queryFn: fetchExercisesPage,
    getNextPageParam: (lastPage, allPages) => {
      // If the last page returned exactly 20 items, there might be a next page.
      return lastPage.length === 20 ? allPages.length : undefined;
    },
    initialPageParam: 0,
  });

  const exercises = data?.pages.flat() || [];

  // Intersection Observer for Infinite Scroll
  const observer = useRef<IntersectionObserver | null>(null);
  const lastExerciseElementRef = useCallback((node: HTMLDivElement | null) => {
    if (isLoading || isFetchingNextPage) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasNextPage) {
        fetchNextPage();
      }
    });

    if (node) observer.current.observe(node);
  }, [isLoading, isFetchingNextPage, hasNextPage, fetchNextPage]);

  // Pre-defined list of primary muscles for clean UI filters
  const bodyParts = [
    'Back', 'Biceps', 'Calves', 'Cardio', 'Chest', 'Forearms',
    'Hamstrings', 'Hips', 'Neck', 'Quadriceps', 'Shoulders',
    'Thighs', 'Triceps', 'Upper Arms', 'Waist'
  ];

  // Pre-defined list of equipment since we don't fetch all exercises upfront
  const equipmentTypes = [
    'Band', 'Barbell', 'Bodyweight/Other', 'Cable', 'Dumbbell',
    'Kettlebell', 'Machine', 'Smith Machine'
  ];

  return (
    <div className="w-full max-w-7xl mx-auto pb-12 animate-fade-rise overflow-x-hidden" id="exercise-library">

      {/* Header Area */}
      <div className="mb-5 sm:mb-8">
        <h1 className="font-instrument text-[1.75rem] sm:text-5xl tracking-tight text-[#000000] dark:text-white mb-1 sm:mb-2">
          Exercise Library
        </h1>
        <p className="font-inter text-sm sm:text-base text-[#6F6F6F] dark:text-gray-400">
          Browse and manage your premium movement database.
        </p>
      </div>

      {/* Toolbar: Search + Filters */}
      <div className="flex flex-col gap-4 sm:gap-5 mb-5 sm:mb-8">
        {/* Search Bar */}
        <div className="relative w-full sm:w-2/3 lg:w-1/2">
          <Search size={18} className="absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exercises..."
            className="w-full pl-10 sm:pl-11 pr-4 py-2.5 sm:py-3 bg-white/50 dark:bg-[#111111]/50 backdrop-blur-md border border-gray-200/80 dark:border-white/10 rounded-xl sm:rounded-2xl focus:outline-none focus:ring-2 focus:ring-black/5 dark:focus:ring-white/10 transition-all text-sm font-inter text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 shadow-sm"
          />
        </div>

        {/* Filter Rows */}
        <div className="flex flex-col gap-3 sm:gap-4 bg-gray-50/50 dark:bg-[#0a0a0a] p-3 sm:p-5 rounded-xl sm:rounded-3xl border border-gray-100 dark:border-white/5">

          {/* Body Part Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <span className="text-[10px] sm:text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider shrink-0 sm:w-24">
              Muscle
            </span>
            <div className="flex items-center gap-1.5 sm:gap-3 overflow-x-auto pb-1.5 sm:pb-2 hide-scrollbar w-full" style={{ WebkitOverflowScrolling: 'touch' }}>
              <button
                onClick={() => setSelectedBodyPart('all')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-medium transition-all duration-300 cursor-pointer ${selectedBodyPart === 'all'
                    ? 'bg-black dark:bg-white text-white dark:text-black shadow-md'
                    : 'bg-white dark:bg-[#111111] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                  }`}
              >
                All
              </button>
              {bodyParts.map((bp) => (
                <button
                  key={bp}
                  onClick={() => setSelectedBodyPart(bp)}
                  className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-medium transition-all duration-300 cursor-pointer ${selectedBodyPart === bp
                      ? 'bg-black dark:bg-white text-white dark:text-black shadow-md'
                      : 'bg-white dark:bg-[#111111] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                    }`}
                >
                  {bp}
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="h-px w-full bg-gradient-to-r from-gray-200 dark:from-white/10 via-gray-100 dark:via-transparent to-transparent"></div>

          {/* Equipment Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <span className="text-[10px] sm:text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider shrink-0 sm:w-24">
              Equipment
            </span>
            <div className="flex items-center gap-1.5 sm:gap-3 overflow-x-auto pb-1.5 sm:pb-2 hide-scrollbar w-full" style={{ WebkitOverflowScrolling: 'touch' }}>
              <button
                onClick={() => setSelectedEquipment('all')}
                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-medium transition-all duration-300 cursor-pointer ${selectedEquipment === 'all'
                    ? 'bg-black dark:bg-white text-white dark:text-black shadow-md'
                    : 'bg-white dark:bg-[#111111] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                  }`}
              >
                All
              </button>
              {equipmentTypes.map((eq) => (
                <button
                  key={eq}
                  onClick={() => setSelectedEquipment(eq)}
                  className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-medium transition-all duration-300 cursor-pointer ${selectedEquipment === eq
                      ? 'bg-black dark:bg-white text-white dark:text-black shadow-md'
                      : 'bg-white dark:bg-[#111111] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                    }`}
                >
                  {eq}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Initial Loading State */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-gray-300 mb-4" />
          <p className="text-sm text-gray-500 font-inter">Loading premium exercises...</p>
        </div>
      ) : (
        <div>
          {/* Results Count */}
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <p className="text-[10px] sm:text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
              {exercises.length} {exercises.length === 1 ? 'Result' : 'Results'} {hasNextPage && '+'}
            </p>
          </div>

          {/* Minimalist Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-6">
            {exercises.map((exercise, index) => {
              const isLastElement = exercises.length === index + 1;
              return (
                <div
                  ref={isLastElement ? lastExerciseElementRef : null}
                  key={exercise.id}
                  className="group relative flex flex-col rounded-xl sm:rounded-3xl border border-gray-200/80 dark:border-white/10 overflow-hidden hover:shadow-xl hover:shadow-black/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
                  onClick={() => setSelectedExercise(exercise)}
                >
                  {/* Image Container (White Top Half) */}
                  <div className="relative aspect-[4/3] sm:aspect-square w-full bg-white dark:bg-white overflow-hidden flex items-center justify-center p-2 sm:p-8">
                    {/* Subtle radial gradient background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-transparent to-gray-100/30 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                    {exercise.image_url ? (
                      <img
                        src={exercise.image_url}
                        alt={exercise.name}
                        className="w-full h-full object-contain mix-blend-multiply filter contrast-105 group-hover:scale-110 transition-transform duration-700 ease-out"
                        loading="lazy"
                      />
                    ) : (
                      <Dumbbell size={28} className="text-gray-300 sm:hidden" />
                    )}
                    {!exercise.image_url && (
                      <Dumbbell size={36} className="text-gray-300 hidden sm:block" />
                    )}

                    {/* Play Button Overlay (Aesthetic) */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/10 backdrop-blur-[2px]">
                      <div className="w-9 h-9 sm:w-14 sm:h-14 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center shadow-xl shadow-black/20 transform scale-90 group-hover:scale-100 transition-transform duration-500 delay-75">
                        <Play size={14} className="text-black ml-0.5 sm:ml-1" />
                      </div>
                    </div>
                  </div>

                  {/* Content (Dark Bottom Half in Dark Mode) */}
                  <div className="p-2.5 sm:p-6 flex flex-col flex-1 bg-gray-50/50 dark:bg-[#0e0e0f] border-t border-gray-100 dark:border-white/5">
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mb-1">
                      <span className="text-[9px] sm:text-xs uppercase tracking-widest font-bold text-gray-700 dark:text-gray-400">
                        {exercise.body_part}
                      </span>
                      {exercise.equipment && (
                        <>
                          <span className="text-[9px] sm:text-xs text-gray-400 dark:text-gray-600">•</span>
                          <span className="text-[9px] sm:text-xs uppercase tracking-widest font-bold text-gray-700 dark:text-gray-400 truncate max-w-[60px] sm:max-w-[120px]">
                            {exercise.equipment}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-inter font-semibold text-gray-900 dark:text-white text-xs sm:text-lg leading-tight line-clamp-2">
                      {exercise.name}
                    </h3>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Paginated Loading State */}
          {isFetchingNextPage && (
            <div className="flex justify-center py-8">
              <Loader2 size={24} className="animate-spin text-gray-400" />
            </div>
          )}

          {/* Empty State */}
          {exercises.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 sm:py-20 text-center border border-dashed border-gray-200 dark:border-white/10 rounded-xl sm:rounded-3xl bg-gray-50/50 dark:bg-[#0a0a0a] px-4">
              <Filter size={36} className="text-gray-300 dark:text-gray-700 mb-3 sm:mb-4 sm:w-12 sm:h-12" />
              <h3 className="text-sm sm:text-base text-gray-900 dark:text-white font-medium mb-1">No exercises match your criteria</h3>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Try adjusting the muscle or equipment filters.</p>
            </div>
          )}
        </div>
      )}

      {/* Exercise Detail Modal */}
      <SupabaseExerciseDetailModal
        isOpen={!!selectedExercise}
        onClose={() => setSelectedExercise(null)}
        exercise={selectedExercise}
        onSwitchExercise={(exercise) => setSelectedExercise(exercise)}
      />
    </div>
  );
}
