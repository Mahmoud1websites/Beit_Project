import { useRef } from 'react';
import type { PointerEvent } from 'react';
import { TIMELINE_TICKS, TOUR_CHAPTERS } from '../../assets/alpineTowerMedia';
import { clamp, scrollToTourTime } from '../../utils/rideMath';

export function BottomCaptions() {
  const tlRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  function scrubToClientX(clientX: number, behavior: ScrollBehavior) {
    const el = tlRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = clamp((clientX - rect.left) / rect.width, 0, 1);
    const t = 5.6 + pct * 3.65;
    scrollToTourTime(t, behavior);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    scrubToClientX(event.clientX, 'auto');
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    scrubToClientX(event.clientX, 'auto');
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <>
      <div id="info" className="info" aria-hidden="true">
        <svg viewBox="0 0 12 16">
          <path d="M2 14V2h5a3 3 0 0 1 0 6H2" />
        </svg>
        <span id="infoT">24/7 SKI VALET</span>
      </div>

      <div id="dashes" className="dashes" role="group" aria-label="Jump to tour chapter">
        {TOUR_CHAPTERS.map((chapter, index) => (
          <button
            key={chapter.id}
            type="button"
            className={`dash-btn${index === 0 ? ' on' : ''}`}
            onClick={() => scrollToTourTime(chapter.t)}
            aria-label={`Jump to ${chapter.label}`}
            title={chapter.label}
            data-label={chapter.label}
          >
            <i />
          </button>
        ))}
      </div>

      <div id="resi" className="resi" aria-hidden="true">
        BEIT RESIDENCES
      </div>

      <div
        id="tl"
        ref={tlRef}
        className="tl"
        role="slider"
        aria-label="Tour time of day"
        aria-valuemin={16}
        aria-valuemax={20.5}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="ln" />
        {TIMELINE_TICKS.map((tick, index) => (
          <div key={tick.label}>
            <div className={`tk p${index}`} />
            <div className={`tt p${index}`}>{tick.label}</div>
          </div>
        ))}
        <div id="scrub" />
        <div id="now">16:00 · GOLDEN HOUR</div>
      </div>
    </>
  );
}
