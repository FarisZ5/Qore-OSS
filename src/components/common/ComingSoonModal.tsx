import { useEffect, useState, useCallback } from 'react';
import { X, Sparkles, Clock } from 'lucide-react';
import { useComingSoon } from '../../contexts/ComingSoonContext';
import { getLaunchTimeLeft, TimeLeft } from '../../config/launch';

export default function ComingSoonModal() {
  const { isOpen, closeComingSoonModal } = useComingSoon();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(getLaunchTimeLeft);

  // Update countdown every second
  useEffect(() => {
    if (!isOpen) return;
    setTimeLeft(getLaunchTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(getLaunchTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  // Handle ESC key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        closeComingSoonModal();
      }
    },
    [isOpen, closeComingSoonModal]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cs-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-fade-in"
        onClick={closeComingSoonModal}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-[#09090B] border border-white/12 p-6 sm:p-8 shadow-2xl z-10 text-center animate-scale-in"
        style={{
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.9), 0 0 40px -10px rgba(213, 246, 2, 0.15)',
        }}
      >
        {/* Subtle decorative glow */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full blur-3xl opacity-20"
          style={{ background: 'var(--q-acid, #D5F602)' }}
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={closeComingSoonModal}
          className="absolute top-4 right-4 p-2 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        {/* Brand Logo & Eyebrow */}
        <div className="flex flex-col items-center mb-5">
          <img
            src="/qore2.png"
            alt="QORE"
            className="h-7 w-auto object-contain mb-3"
          />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-semibold uppercase tracking-wider bg-white/5 border border-white/10 text-[var(--q-acid,#D5F602)]">
            <Sparkles size={12} />
            <span>Official Launch in 3 Days</span>
          </div>
        </div>

        {/* Headline */}
        <h3
          id="cs-modal-title"
          className="text-2xl sm:text-3xl font-bold font-sans tracking-tight text-white mb-2"
        >
          SOMETHING POWERFUL IS <span style={{ color: 'var(--q-acid, #D5F602)' }}>COMING.</span>
        </h3>

        {/* Subtitle */}
        <p className="text-sm sm:text-base text-white/60 max-w-md mx-auto mb-6 leading-relaxed">
          We are currently putting the final touches on the coach workspace. Log in and program creation will open in:
        </p>

        {/* Countdown Grid */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-7 max-w-md mx-auto">
          {/* Days */}
          <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-white/[0.03] border border-white/10">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {String(timeLeft.days).padStart(2, '0')}
            </span>
            <span className="text-[10px] uppercase font-mono tracking-widest text-white/40 mt-1">
              Days
            </span>
          </div>

          {/* Hours */}
          <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-white/[0.03] border border-white/10">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {String(timeLeft.hours).padStart(2, '0')}
            </span>
            <span className="text-[10px] uppercase font-mono tracking-widest text-white/40 mt-1">
              Hours
            </span>
          </div>

          {/* Minutes */}
          <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-white/[0.03] border border-white/10">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {String(timeLeft.minutes).padStart(2, '0')}
            </span>
            <span className="text-[10px] uppercase font-mono tracking-widest text-white/40 mt-1">
              Mins
            </span>
          </div>

          {/* Seconds */}
          <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-white/[0.03] border border-white/10">
            <span
              className="font-mono text-2xl sm:text-3xl font-bold tracking-tight"
              style={{ color: 'var(--q-acid, #D5F602)' }}
            >
              {String(timeLeft.seconds).padStart(2, '0')}
            </span>
            <span className="text-[10px] uppercase font-mono tracking-widest text-white/40 mt-1">
              Secs
            </span>
          </div>
        </div>

        {/* Feature summary points */}
        <div className="bg-white/[0.02] border border-white/6 rounded-xl p-3.5 mb-6 text-left text-xs text-white/60 space-y-1.5 font-mono">
          <div className="flex items-center gap-2">
            <Clock size={13} style={{ color: 'var(--q-acid, #D5F602)', flexShrink: 0 }} />
            <span>AI Program Builder &amp; 1,300+ Exercise Library</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={13} style={{ color: 'var(--q-acid, #D5F602)', flexShrink: 0 }} />
            <span>Branded PDF Export with Exercise QR Video Codes</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={closeComingSoonModal}
          className="q-btn q-btn--acid w-full py-3 text-sm font-semibold tracking-wide"
        >
          Got It, Keep Me Posted
        </button>
      </div>
    </div>
  );
}
