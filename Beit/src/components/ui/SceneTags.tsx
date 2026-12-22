import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { SCENE_TAGS } from '../../assets/alpineTowerMedia';

export function SceneTags() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const tagRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (selectedIndex === null) return;

    const onPointerDown = (event: MouseEvent) => {
      const activeEl = tagRefs.current[selectedIndex];
      if (activeEl && !activeEl.contains(event.target as Node)) {
        setSelectedIndex(null);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedIndex(null);
    };

    const onScroll = () => {
      const activeEl = tagRefs.current[selectedIndex];
      if (activeEl && !activeEl.classList.contains('show')) {
        setSelectedIndex(null);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, [selectedIndex]);

  return (
    <>
      {SCENE_TAGS.map((tag, index) => {
        const isOpen = selectedIndex === index;

        return (
          <div
            key={tag.text}
            ref={(el) => {
              tagRefs.current[index] = el;
            }}
            className={`tag${isOpen ? ' tag--open' : ''}`}
          >
            {isOpen && (
              <div className="tag-popover" role="dialog" aria-label={tag.text}>
                <div className="tag-popover-head">
                  <span className="tag-popover-role">{tag.roleLabel}</span>
                  <button
                    type="button"
                    className="tag-popover-close"
                    onClick={() => setSelectedIndex(null)}
                    aria-label="Close hotspot details"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
                <strong className="tag-popover-title">{tag.text}</strong>
                <p className="tag-popover-copy">{tag.detail}</p>
                <Link
                  to={tag.to}
                  className="tag-popover-cta"
                  onClick={() => setSelectedIndex(null)}
                >
                  <span>{tag.ctaLabel}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>
            )}

            <button
              type="button"
              className="tag-btn"
              onClick={() => setSelectedIndex((cur) => (cur === index ? null : index))}
              aria-expanded={isOpen}
              title={`Inspect ${tag.text}`}
            >
              <span>{tag.text}</span>
            </button>
            <i aria-hidden="true" />
            <b aria-hidden="true" />
          </div>
        );
      })}
    </>
  );
}
