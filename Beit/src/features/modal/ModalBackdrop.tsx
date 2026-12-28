import { useEffect, useLayoutEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { isTopPopup, keepTabInside, lockPageBehind } from './pageLock';

type ModalBackdropProps = Omit<HTMLAttributes<HTMLDivElement>, 'onClick'> & {
  onClose: () => void;
  /** True while something is being saved: the pop-up can't be closed then. */
  busy?: boolean;
  children: ReactNode;
};

/**
 * The dimmed layer around every pop-up on the website. It closes the pop-up
 * with Escape or a click outside, and keeps the page behind it out of reach
 * (see pageLock.ts).
 */
export function ModalBackdrop({
  onClose,
  busy = false,
  className = 'll-modal-backdrop',
  children,
  ...rest
}: ModalBackdropProps) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef({ onClose, busy });

  useEffect(() => {
    latest.current = { onClose, busy };
  });

  useLayoutEffect(() => {
    const popup = ref.current;
    if (!popup) return;
    const unlock = lockPageBehind(popup);

    function handleKeyDown(event: KeyboardEvent) {
      if (!popup || !isTopPopup(popup)) return;
      if (event.key === 'Escape') {
        if (!latest.current.busy) latest.current.onClose();
        return;
      }
      keepTabInside(popup, event);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      unlock();
    };
  }, []);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      {...rest}
      className={`${className} modal-backdrop`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      {children}
    </div>
  );
}
