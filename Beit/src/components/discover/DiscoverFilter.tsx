import { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useLanguage } from '../../features/i18n/useLanguage';
import type { CityOption } from './discoverText';

interface DiscoverFilterProps {
  cities: CityOption[];
  city: string;
  onCityChange: (city: string) => void;
  vacantOnly: boolean;
  onVacantOnlyChange: (vacantOnly: boolean) => void;
}

/** Filter button on the Discover page. It opens the city and vacancy choices. */
export function DiscoverFilter({
  cities,
  city,
  onCityChange,
  vacantOnly,
  onVacantOnlyChange,
}: DiscoverFilterProps) {
  const { tx } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const activeCount = (city ? 1 : 0) + (vacantOnly ? 1 : 0);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="discover-filter" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="discover-filter-panel"
        onClick={() => setOpen((current) => !current)}
        className={`discover-filter-btn${activeCount > 0 ? ' is-active' : ''}`}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>
          {activeCount > 0
            ? tx(`Filter (${activeCount})`, `تصفية (${activeCount})`)
            : tx('Filter', 'تصفية')}
        </span>
      </button>

      {open && (
        <div id="discover-filter-panel" className="discover-filter-panel">
          <div role="group" aria-labelledby="discover-filter-city">
            <p id="discover-filter-city" className="discover-filter-label">
              {tx('City', 'المدينة')}
            </p>
            <div className="discover-filter-cities">
              {[{ key: '', name: tx('All cities', 'كل المدن') }, ...cities].map(
                ({ key, name }) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={city === key}
                    onClick={() => onCityChange(key)}
                    className={`discover-chip${city === key ? ' discover-chip--active' : ''}`}
                  >
                    {name}
                  </button>
                )
              )}
            </div>
          </div>

          <label className="discover-filter-check">
            <input
              type="checkbox"
              checked={vacantOnly}
              onChange={(event) => onVacantOnlyChange(event.target.checked)}
            />
            <span>{tx('Vacant only', 'الشاغرة فقط')}</span>
          </label>

          {activeCount > 0 && (
            <button
              type="button"
              className="discover-filter-clear"
              onClick={() => {
                onCityChange('');
                onVacantOnlyChange(false);
                buttonRef.current?.focus();
              }}
            >
              {tx('Clear filters', 'إزالة التصفية')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
