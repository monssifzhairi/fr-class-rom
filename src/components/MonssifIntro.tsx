import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface MonssifIntroProps {
  onFinish: () => void;
  visible: boolean;
  isReady: boolean;
}

/**
 * MONSSIF CLASSROOM cinematic loading experience.
 *
 * Shows during genuine initial application/authentication loading only.
 * Deep cinematic background, centered MONSSIF wordmark, thin progress line,
 * minimal animated indicator. Respects prefers-reduced-motion.
 *
 * Never adds artificial delays. Completes when auth is ready and the
 * exit animation has played. Never traps users — if auth fails, the parent
 * shows an error/retry state instead.
 */
export function MonssifIntro({ onFinish, visible, isReady }: MonssifIntroProps) {
  const prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [phase, setPhase] = useState<'entering' | 'ready' | 'exiting' | 'done'>('entering');
  const [progress, setProgress] = useState(0);
  const progressRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);

  // Track auth readiness
  useEffect(() => {
    if (!visible) return;
    if (isReady && phase === 'entering') {
      setPhase('ready');
    }
  }, [isReady, visible, phase]);

  // Animate progress line smoothly
  useEffect(() => {
    if (!visible || prefersReducedMotion) {
      progressRef.current = 100;
      setProgress(100);
      return;
    }

    let target = 0;
    if (phase === 'ready') target = 100;

    const start = progressRef.current;
    const startTime = performance.now();
    const duration = 600; // ms for progress to reach target

    const step = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const ease = 1 - Math.pow(1 - p, 3);
      progressRef.current = start + (target - start) * ease;
      setProgress(progressRef.current);

      if (p < 1) {
        animationFrameRef.current = requestAnimationFrame(step);
      } else {
        progressRef.current = target;
        setProgress(target);
      }
    };

    animationFrameRef.current = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animationFrameRef.current);
    };
  }, [visible, phase, prefersReducedMotion]);

  // Exit after ready phase completes (progress reaches 100%)
  useEffect(() => {
    if (phase !== 'ready') return;

    const timer = setTimeout(() => {
      setPhase('exiting');
    }, prefersReducedMotion ? 0 : 400);

    return () => clearTimeout(timer);
  }, [phase, prefersReducedMotion]);

  // Final callback when exit animation completes
  useEffect(() => {
    if (phase !== 'exiting') return;

    const timer = setTimeout(() => {
      setPhase('done');
      onFinish();
    }, prefersReducedMotion ? 0 : 300);

    return () => clearTimeout(timer);
  }, [phase, prefersReducedMotion, onFinish]);

  if (!visible || phase === 'done') return null;

  const isExiting = phase === 'exiting';
  const opacity = isExiting ? 0 : 1;
  const scale = isExiting ? 0.96 : 1;

  return (
    <div
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center justify-center',
        'transition-all duration-500 ease-out',
        'opacity-' + (isExiting ? 0 : 100),
      )}
      style={{ opacity, transform: `scale(${scale})` }}
    >
      {/* Deep cinematic background */}
      <div className="cinematic-bg absolute inset-0" />

      {/* Centered content */}
      <div className="flex flex-col items-center justify-center gap-4 text-center">
        {/* MONSSIF wordmark + brand signature */}
        <div className="cinematic-wordmark flex flex-col items-center gap-1">
          <p className="text-4xl font-extrabold tracking-tighter text-foreground">
            MONSSIF
          </p>
          <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Classroom
          </p>
          <p className="text-[10px] font-medium tracking-[0.15em] text-muted-foreground/70 uppercase">
            MONSSIF // DIGITAL LAB
          </p>
        </div>

        {/* Thin progress line */}
        <div className="w-64 h-[1px] overflow-hidden">
          <div
            className="cinematic-progress-line h-full"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Minimal animated indicator */}
        {!prefersReducedMotion && (
          <div className="mt-3 flex h-6 w-6 items-center justify-center">
            <div className="cinematic-indicator" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}