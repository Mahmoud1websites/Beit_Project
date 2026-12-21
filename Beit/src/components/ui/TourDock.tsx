import { useEffect, useState } from 'react';
import { ArrowUp, Pause, Play } from 'lucide-react';
import { getTourDenom } from '../../utils/rideMath';

export function TourDock() {
  const [autoTour, setAutoTour] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const maxTourY = getTourDenom();
      setAtEnd(window.scrollY >= maxTourY - 40);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!autoTour) return;

    let rafId = 0;
    let lastTime = performance.now();
    const maxTourY = getTourDenom();

    const stopTour = () => setAutoTour(false);
    window.addEventListener('wheel', stopTour, { passive: true, once: true });
    window.addEventListener('touchstart', stopTour, { passive: true, once: true });

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const nextY = window.scrollY + dt * Math.max(220, maxTourY / 18);
      if (nextY >= maxTourY) {
        window.scrollTo({ top: maxTourY, behavior: 'auto' });
        setAutoTour(false);
        return;
      }

      window.scrollTo({ top: nextY, behavior: 'auto' });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', stopTour);
      window.removeEventListener('touchstart', stopTour);
    };
  }, [autoTour]);

  function handleToggleTour() {
    if (atEnd) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAutoTour((running) => !running);
  }

  return (
    <div className="tour-dock" aria-label="Tower tour controls">
      <button
        type="button"
        className={`tour-dock-btn${autoTour ? ' tour-dock-btn--active' : ''}`}
        onClick={handleToggleTour}
      >
        {atEnd ? (
          <>
            <ArrowUp size={14} aria-hidden="true" />
            <span>Back to top</span>
          </>
        ) : autoTour ? (
          <>
            <Pause size={14} aria-hidden="true" />
            <span>Pause tour</span>
          </>
        ) : (
          <>
            <Play size={14} aria-hidden="true" />
            <span>Auto tour</span>
          </>
        )}
      </button>
    </div>
  );
}
