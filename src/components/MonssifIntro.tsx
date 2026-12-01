import { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MonssifIntroProps {
  onFinish: () => void;
  visible: boolean;
}

/**
 * MONSSIF brand introduction — elegant full-screen loading experience.
 * Shows the wordmark with a subtle light sweep, then transitions into the app.
 * Respects prefers-reduced-motion.
 */
export function MonssifIntro({ onFinish, visible }: MonssifIntroProps) {
  const [phase, setPhase] = useState<'wordmark' | 'classroom' | 'done'>('wordmark');
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const totalDuration = prefersReducedMotion ? 400 : 1800;

  useEffect(() => {
    if (!visible) return;

    const timer = setTimeout(() => {
      setPhase('classroom');
    }, prefersReducedMotion ? 200 : 700);

    const finishTimer = setTimeout(() => {
      setPhase('done');
      setTimeout(() => onFinish(), prefersReducedMotion ? 100 : 400);
    }, totalDuration);

    return () => {
      clearTimeout(timer);
      clearTimeout(finishTimer);
    };
  }, [visible, onFinish, prefersReducedMotion, totalDuration]);

  if (!visible) return null;
  if (phase === 'done') return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center transition-opacity duration-500"
    >
      {/* Background using active theme */}
      <div className="absolute inset-0" />

      {/* Wordmark */}
      <div
        className={cn(
          'relative flex flex-col items-center justify-center gap-2 transition-all duration-700',
          phase === 'wordmark' ? 'opacity-100 scale-100' : 'opacity-0 scale-90 pointer-events-none',
        )}
      >
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xl shadow-primary/25">
          <GraduationCap className="h-8 w-8" aria-hidden />
        </div>

        <div className="text-center">
          <p className="font-display text-sm font-bold uppercase tracking-[0.24em] text-primary">
            MONSSIF
          </p>
          {phase === 'classroom' && (
            <p className="mt-1 font-display text-[13px] font-bold uppercase tracking-[0.2em] text-primary/80">
              Classroom
            </p>
          )}
        </div>

        {/* Light sweep accent */}
        <div
          className={cn(
            'absolute -top-1/2 -start-1/2 w-full h-full rounded-2xl bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none',
            prefersReducedMotion || phase === 'wordmark' ? 'animate-sweep' : 'animate-sweep',
          )}
          aria-hidden
        />
      </div>

      {/* Subtle loading indicator */}
      {!prefersReducedMotion && (
        <div className="mt-8 flex h-1 w-24 items-center overflow-hidden rounded-full bg-muted">
          <div className="h-full w-full bg-primary animate-pulse-soft" />
        </div>
      )}
    </div>
  );
}
