import React, { useRef, useState } from 'react';
import { Play } from 'lucide-react';

// ─── Exercise Video Preview ─────────────────────────────────────────────────
// A small, muted, looping video preview that plays on hover.
// Falls back to a colored thumbnail with a play icon.

interface ExerciseVideoPreviewProps {
  videoUrl?: string;
  imageUrl?: string;
  exerciseName: string;
  thumbnailColor: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: { width: 44, height: 44, iconSize: 14 },
  md: { width: 64, height: 64, iconSize: 18 },
  lg: { width: 160, height: 120, iconSize: 28 },
};

export default function ExerciseVideoPreview({
  videoUrl,
  imageUrl,
  exerciseName,
  thumbnailColor,
  size = 'sm',
}: ExerciseVideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [hasError, setHasError] = useState(false);
  const dims = SIZES[size];

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (!imageUrl && videoRef.current && !hasError) {
      videoRef.current.play().catch(() => setHasError(true));
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (!imageUrl && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  return (
    <div
      className="exercise-video-preview overflow-hidden"
      style={{
        width: dims.width,
        height: dims.height,
        '--thumb-color': thumbnailColor,
      } as React.CSSProperties}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      title={`${exerciseName} — hover to preview`}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={exerciseName}
          className="w-full h-full object-cover"
          onError={() => setHasError(true)}
        />
      ) : (
        <>
          {/* Video element (always rendered, plays on hover) */}
          {!hasError && videoUrl && (
            <video
              ref={videoRef}
              src={videoUrl}
              muted
              loop
              playsInline
              preload="metadata"
              className={`exercise-video-el ${isHovered ? 'exercise-video-el--playing' : ''}`}
              onError={() => setHasError(true)}
            />
          )}

          {/* Thumbnail fallback / overlay */}
          <div className={`exercise-video-thumb ${isHovered && !hasError ? 'exercise-video-thumb--hidden' : ''}`}>
            <Play size={dims.iconSize} />
          </div>
        </>
      )}
    </div>
  );
}
