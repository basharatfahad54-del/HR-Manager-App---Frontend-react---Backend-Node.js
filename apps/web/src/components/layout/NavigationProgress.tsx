import { useLocation } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useEffect } from 'react';

/** Scroll position plus a short route-change sweep, rendered as a thin top bar. */
export function NavigationProgress() {
  const { pathname } = useLocation();
  const reducedMotion = useReducedMotion();
  const progress = useMotionValue(0);
  const smooth = useSpring(progress, { stiffness: 240, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const documentElement = document.documentElement;
      const scrollable = documentElement.scrollHeight - window.innerHeight;
      progress.set(scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0);
    };

    // Flash a short sweep on navigation, then settle to the real scroll position.
    progress.set(0.55);
    frame = window.requestAnimationFrame(update);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [pathname, progress]);

  return (
    <motion.div
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        zIndex: 2000,
        background: 'linear-gradient(90deg, #60a5fa, #7c3aed)',
        transformOrigin: '0% 50%',
        scaleX: reducedMotion ? progress : smooth,
      }}
    />
  );
}
