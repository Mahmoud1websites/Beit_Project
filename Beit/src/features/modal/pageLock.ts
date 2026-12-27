/**
 * Pop-up behaviour for the whole website lives in this file.
 *
 * While a pop-up is open, the page behind it cannot be scrolled, clicked or
 * reached with the keyboard. Set this to `false` to let people keep using the
 * page behind an open pop-up. Nothing else has to change.
 */
export const LOCK_PAGE_BEHIND_POPUPS = true;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const openPopups: HTMLElement[] = [];
let inertElements: HTMLElement[] = [];
let observer: MutationObserver | null = null;
let restoreScroll: (() => void) | null = null;

/** Messages (toasts) stay readable above a pop-up. */
function staysActive(element: Element): boolean {
  return (
    element.matches('script, style, link, [data-rht-toaster]') ||
    element.querySelector('[data-rht-toaster]') !== null
  );
}

function releaseBackground() {
  observer?.disconnect();
  observer = null;
  inertElements.forEach((element) => element.removeAttribute('inert'));
  inertElements = [];
}

/** Turns off everything on the page except the pop-up on top. */
function blockBackground() {
  releaseBackground();
  const top = openPopups[openPopups.length - 1];
  if (!top) return;

  observer = new MutationObserver(blockBackground);
  let current: HTMLElement = top;
  while (current !== document.body && current.parentElement) {
    const parent: HTMLElement = current.parentElement;
    for (const sibling of Array.from(parent.children)) {
      if (
        sibling === current ||
        !(sibling instanceof HTMLElement) ||
        sibling.hasAttribute('inert') ||
        staysActive(sibling)
      ) {
        continue;
      }
      sibling.setAttribute('inert', '');
      inertElements.push(sibling);
    }
    // Content that loads behind an open pop-up must be blocked too.
    observer.observe(parent, { childList: true });
    current = parent;
  }
}

function stopScrolling(): () => void {
  const root = document.documentElement;
  const previousOverflow = root.style.overflow;
  const previousPadding = root.style.paddingInlineEnd;
  const scrollbarWidth = window.innerWidth - root.clientWidth;
  root.style.overflow = 'hidden';
  // Keeps the page from jumping sideways when its scrollbar goes away.
  if (scrollbarWidth > 0) root.style.paddingInlineEnd = `${scrollbarWidth}px`;
  return () => {
    root.style.overflow = previousOverflow;
    root.style.paddingInlineEnd = previousPadding;
  };
}

export function isTopPopup(popup: HTMLElement | null): boolean {
  return popup !== null && openPopups[openPopups.length - 1] === popup;
}

/** Keeps Tab and Shift+Tab going around inside the open pop-up. */
export function keepTabInside(popup: HTMLElement, event: KeyboardEvent) {
  if (!LOCK_PAGE_BEHIND_POPUPS || event.key !== 'Tab') return;
  const items = Array.from(popup.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (item) => item.offsetParent !== null
  );
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  const active = document.activeElement;
  const outside = !popup.contains(active) || active === popup;
  if (event.shiftKey && (active === first || outside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || outside)) {
    event.preventDefault();
    first.focus();
  }
}

/** Opens a pop-up. Call the returned function when it closes. */
export function lockPageBehind(popup: HTMLElement): () => void {
  const openedFrom = document.activeElement;
  openPopups.push(popup);

  if (LOCK_PAGE_BEHIND_POPUPS) {
    restoreScroll ??= stopScrolling();
    blockBackground();
  }
  if (!popup.contains(document.activeElement)) popup.focus({ preventScroll: true });

  return () => {
    const index = openPopups.indexOf(popup);
    if (index !== -1) openPopups.splice(index, 1);
    if (LOCK_PAGE_BEHIND_POPUPS) {
      blockBackground();
      if (openPopups.length === 0) {
        restoreScroll?.();
        restoreScroll = null;
      }
    }
    // Go back to the button that opened the pop-up.
    if (openedFrom instanceof HTMLElement && openedFrom.isConnected) {
      openedFrom.focus({ preventScroll: true });
    }
  };
}
