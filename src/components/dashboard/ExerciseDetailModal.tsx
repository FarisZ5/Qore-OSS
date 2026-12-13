import React, { useEffect, useState } from 'react';
import { X, Play, Dumbbell, Target, RefreshCw, CheckCircle2 } from 'lucide-react';
import { EXERCISE_DATABASE, type ExerciseData } from '../../data/exercises';

interface ExerciseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise: ExerciseData | null;
  onSwitchExercise: (exercise: ExerciseData) => void;
}

export default function ExerciseDetailModal({ isOpen, onClose, exercise, onSwitchExercise }: ExerciseDetailModalProps) {
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isClosing, setIsClosing] = useState(false);
  const [visible, setVisible] = useState(false);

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

  return (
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

        {/* Video / Image Header Area */}
        <div className="relative w-full aspect-video bg-black flex-shrink-0">
          {exercise.imageUrl ? (
            <img
              key={exercise.imageUrl}
              src={exercise.imageUrl}
              alt={exercise.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <video
              key={exercise.videoUrl} // Force re-render of video when exercise changes
              src={exercise.videoUrl}
              autoPlay={isVideoPlaying}
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
          
          {/* Title overlay */}
          <div className="absolute bottom-6 left-6 right-6">
            <h2 className="font-instrument text-3xl sm:text-4xl text-white mb-2 shadow-sm animate-in slide-in-from-bottom-4 duration-500 delay-100">
              {exercise.name}
            </h2>
            <div className="flex flex-wrap gap-2 animate-in fade-in duration-500 delay-200">
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md text-white text-xs font-semibold uppercase tracking-wider rounded-lg border border-white/10">
                {exercise.category}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 font-inter">
          
          {/* Key Meta Info */}
          <div className="flex flex-wrap gap-6 mb-8 pb-8 border-b border-black/10 dark:border-white/10 animate-in slide-in-from-bottom-4 duration-500 delay-150 fill-mode-both">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-[#111111] flex items-center justify-center text-gray-900 dark:text-white border border-black/5 dark:border-white/5">
                <Target size={18} />
              </div>
              <div>
                <p className="text-xs text-[#6F6F6F] dark:text-gray-400 uppercase tracking-wider font-semibold">Primary Muscle</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{exercise.primaryMuscle}</p>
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

          {/* Description */}
          {exercise.description && (
            <div className="mb-8 animate-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">About this Exercise</h3>
              <p className="text-sm text-[#6F6F6F] dark:text-gray-300 leading-relaxed">
                {exercise.description}
              </p>
            </div>
          )}

          {/* Instructions */}
          {exercise.instructions && exercise.instructions.length > 0 && (
            <div className="mb-8 animate-in slide-in-from-bottom-4 duration-500 delay-300 fill-mode-both">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">How to Perform</h3>
              <div className="flex flex-col gap-4">
                {exercise.instructions.map((step, idx) => (
                  <div key={idx} className="flex gap-4">
                    <div className="w-6 h-6 rounded-full bg-[#000000] dark:bg-white text-white dark:text-black flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
                      {step}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Alternatives */}
          {exercise.alternatives && exercise.alternatives.length > 0 && (
            <div className="animate-in slide-in-from-bottom-4 duration-500 delay-500 fill-mode-both">
              <div className="flex items-center gap-2 mb-4">
                <RefreshCw size={18} className="text-gray-900 dark:text-white" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Alternative Exercises</h3>
              </div>
              <p className="text-xs text-[#6F6F6F] dark:text-gray-400 mb-4">
                Don't have the equipment or prefer a different movement? Try these instead:
              </p>
              <div className="flex flex-wrap gap-2">
                {exercise.alternatives.map((alt, idx) => {
                  const altExercise = EXERCISE_DATABASE.find(ex => ex.name.toLowerCase() === alt.toLowerCase());
                  
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (altExercise) {
                          onSwitchExercise(altExercise);
                        }
                      }}
                      className={`px-4 py-2 bg-gray-50 dark:bg-[#111111] border border-black/5 dark:border-white/5 rounded-xl text-sm font-medium text-gray-800 dark:text-gray-200 transition-all ${altExercise ? 'hover:bg-gray-100 hover:scale-105 dark:hover:bg-[#1a1a1a] cursor-pointer shadow-sm hover:shadow-md border-black/10 dark:border-white/10' : 'cursor-default opacity-80'}`}
                      disabled={!altExercise}
                      title={altExercise ? `View ${alt}` : `${alt} not in database`}
                    >
                      {alt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
