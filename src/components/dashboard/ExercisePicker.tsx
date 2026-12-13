import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, X, Check, Dumbbell } from 'lucide-react';
import { SupabaseExercise } from './WorkoutBuilder';

interface ExercisePickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (exerciseId: string) => void;
  selectedExerciseId: string;
  availableExercises: SupabaseExercise[];
}

export default function ExercisePicker({
  isOpen,
  onClose,
  onSelect,
  selectedExerciseId,
  availableExercises,
}: ExercisePickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBodyPart, setSelectedBodyPart] = useState('all');
  const [selectedEquipment, setSelectedEquipment] = useState('all');
  const [visibleCount, setVisibleCount] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset page size and search when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedBodyPart('all');
      setSelectedEquipment('all');
      setVisibleCount(50);
      
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

const BODY_PARTS = [
  'Back',
  'Biceps',
  'Calves',
  'Cardio',
  'Chest',
  'Forearms',
  'Hamstrings',
  'Hips',
  'Neck',
  'Quadriceps',
  'Shoulders',
  'Thighs',
  'Triceps',
  'Upper Arms',
  'Waist',
];

// Derive unique equipment from the exercises list to build dynamic filters, use static body parts list
  const filterOptions = useMemo(() => {
    const equipment = new Set<string>();

    availableExercises.forEach((ex) => {
      if (ex.equipment) equipment.add(ex.equipment);
    });

    return {
      bodyParts: BODY_PARTS,
      equipment: Array.from(equipment).sort(),
    };
  }, [availableExercises]);

  // Filtered exercises list
  const filteredExercises = useMemo(() => {
    return availableExercises.filter((ex) => {
      const matchesSearch =
        !searchQuery.trim() ||
        ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ex.body_part && ex.body_part.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (ex.equipment && ex.equipment.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesBodyPart =
        selectedBodyPart === 'all' ||
        (ex.body_part && ex.body_part.toLowerCase().includes(selectedBodyPart.toLowerCase()));

      const matchesEquipment =
        selectedEquipment === 'all' ||
        (ex.equipment && ex.equipment.toLowerCase() === selectedEquipment.toLowerCase());

      return matchesSearch && matchesBodyPart && matchesEquipment;
    });
  }, [availableExercises, searchQuery, selectedBodyPart, selectedEquipment]);

  // Infinite scroll trigger when reaching bottom of container
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollHeight - target.scrollTop <= target.clientHeight + 100) {
      if (visibleCount < filteredExercises.length) {
        setVisibleCount((prev) => prev + 50);
      }
    }
  };

  if (!isOpen) return null;

  const visibleExercises = filteredExercises.slice(0, visibleCount);

  return (
    <div className="exercise-picker-overlay" onClick={onClose}>
      <div
        className="exercise-picker-container"
        onClick={(e) => e.stopPropagation()}
        ref={containerRef}
      >
        {/* Header */}
        <div className="exercise-picker-header">
          <h2 className="exercise-picker-title font-instrument text-2xl text-gray-900 dark:text-white">
            Select Exercise
          </h2>
          <button className="exercise-picker-close" onClick={onClose} aria-label="Close picker">
            <X size={20} />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="exercise-picker-search-area">
          <div className="exercise-picker-search-wrapper">
            <Search className="exercise-picker-search-icon" size={18} />
            <input
              type="text"
              placeholder="Search 1,000+ exercises by name, muscle, equipment..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(50); // reset page view
              }}
              className="exercise-picker-search-input font-inter"
              autoFocus
            />
          </div>

          <div className="exercise-picker-filters-row font-inter">
            {/* Body Part Filter Group */}
            {filterOptions.bodyParts.length > 0 && (
              <div className="exercise-picker-filter-group">
                <span className="exercise-picker-filter-label">Muscle:</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBodyPart('all');
                    setVisibleCount(50);
                  }}
                  className={`exercise-picker-chip ${selectedBodyPart === 'all' ? 'exercise-picker-chip--active' : ''}`}
                >
                  All
                </button>
                {filterOptions.bodyParts.map((part) => (
                  <button
                    key={part}
                    type="button"
                    onClick={() => {
                      setSelectedBodyPart(part);
                      setVisibleCount(50);
                    }}
                    className={`exercise-picker-chip ${selectedBodyPart === part ? 'exercise-picker-chip--active' : ''}`}
                  >
                    {part}
                  </button>
                ))}
              </div>
            )}

            {/* Equipment Filter Group */}
            {filterOptions.equipment.length > 0 && (
              <div className="exercise-picker-filter-group">
                <span className="exercise-picker-filter-label">Equip:</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEquipment('all');
                    setVisibleCount(50);
                  }}
                  className={`exercise-picker-chip ${selectedEquipment === 'all' ? 'exercise-picker-chip--active' : ''}`}
                >
                  All
                </button>
                {filterOptions.equipment.map((equip) => (
                  <button
                    key={equip}
                    type="button"
                    onClick={() => {
                      setSelectedEquipment(equip);
                      setVisibleCount(50);
                    }}
                    className={`exercise-picker-chip ${selectedEquipment === equip ? 'exercise-picker-chip--active' : ''}`}
                  >
                    {equip}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Results List */}
        <div className="exercise-picker-results" onScroll={handleScroll}>
          {visibleExercises.length > 0 ? (
            visibleExercises.map((ex) => {
              const isSelected = selectedExerciseId === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    onSelect(ex.id);
                    onClose();
                  }}
                  className={`exercise-picker-row ${isSelected ? 'exercise-picker-row--selected' : ''}`}
                >
                  <div className="exercise-picker-row-thumb">
                    {ex.image_url ? (
                      <img src={ex.image_url} alt={ex.name} loading="lazy" />
                    ) : (
                      <Dumbbell className="exercise-picker-row-thumb-placeholder" size={20} />
                    )}
                  </div>
                  <div className="exercise-picker-row-details">
                    <div className="exercise-picker-row-name font-inter">{ex.name}</div>
                    <div className="exercise-picker-row-meta font-inter">
                      {ex.body_part} • {ex.equipment}
                    </div>
                  </div>
                  {isSelected && (
                    <div className="exercise-picker-row-check">
                      <Check size={12} strokeWidth={3} />
                    </div>
                  )}
                </button>
              );
            })
          ) : (
            <div className="exercise-picker-empty font-inter">
              <Dumbbell size={36} className="opacity-20 mb-2" />
              <div className="exercise-picker-empty-text">No exercises found</div>
              <p className="text-xs text-gray-400">
                Try adjusting your search query or filters.
              </p>
            </div>
          )}

          {visibleCount < filteredExercises.length && (
            <div className="text-center py-3 text-xs text-gray-400 font-inter">
              Scrolling to load more exercises ({filteredExercises.length - visibleCount} remaining)...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
