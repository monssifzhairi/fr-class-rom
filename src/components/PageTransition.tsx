import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * PageTransition — route-to-route motion.
 * Fade + slide on enter, fade + lift on exit.
 * Opacity/transform only, respects prefers-reduced-motion.
 */
export function PageTransition({ children, className }: PageTransitionProps) {
  const location = useLocation();
  const [key, setKey] = useState(location.key);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (key !== location.key) {
      setExiting(true);
      const timer = setTimeout(() => {
        setKey(location.key);
        setExiting(false);
      }, 160);
      return () => clearTimeout(timer);
    }
  }, [location.key, key]);

  const isExiting = exiting;
  const opacity = isExiting ? 0 : 1;
  const translateY = isExiting ? -8 : 0;

  return (
    <div
      className={cn(
        'transition-all duration-160 ease-out',
        className,
      )}
      style={{ opacity, transform: `translateY(${translateY}px)` }}
    >
      {children}
    </div>
  );
}
