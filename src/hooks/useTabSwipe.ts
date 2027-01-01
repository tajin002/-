import { useRef, type TouchEvent } from 'react';

interface UseTabSwipeOptions {
  enabled: boolean;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  threshold?: number;
}

function isInteractiveOrScrollableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  let el: HTMLElement | null = target;
  while (el) {
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) {
      return true;
    }
    if (el.getAttribute('role') === 'dialog') {
      return true;
    }
    // Respect horizontal scroll strips (month bar, data tables)
    if (el.scrollWidth > el.clientWidth + 4) {
      const style = window.getComputedStyle(el);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

export function useTabSwipe({
  enabled,
  onSwipeLeft,
  onSwipeRight,
  threshold = 65,
}: UseTabSwipeOptions) {
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const lockedOutRef = useRef(false);

  const onTouchStart = (e: TouchEvent<HTMLElement>) => {
    if (!enabled || e.touches.length !== 1) {
      lockedOutRef.current = true;
      return;
    }
    if (isInteractiveOrScrollableTarget(e.target)) {
      lockedOutRef.current = true;
      return;
    }
    lockedOutRef.current = false;
    startXRef.current = e.touches[0].clientX;
    startYRef.current = e.touches[0].clientY;
  };

  const onTouchMove = (e: TouchEvent<HTMLElement>) => {
    if (lockedOutRef.current || startXRef.current === null || startYRef.current === null) {
      return;
    }
    if (e.touches.length !== 1) {
      lockedOutRef.current = true;
      return;
    }
    const dx = e.touches[0].clientX - startXRef.current;
    const dy = e.touches[0].clientY - startYRef.current;

    // If user starts scrolling vertically, cancel horizontal tab swipe immediately
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
      lockedOutRef.current = true;
    }
  };

  const onTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (
      lockedOutRef.current ||
      startXRef.current === null ||
      startYRef.current === null ||
      e.changedTouches.length !== 1
    ) {
      startXRef.current = null;
      startYRef.current = null;
      lockedOutRef.current = false;
      return;
    }

    const dx = e.changedTouches[0].clientX - startXRef.current;
    const dy = e.changedTouches[0].clientY - startYRef.current;

    startXRef.current = null;
    startYRef.current = null;
    lockedOutRef.current = false;

    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        onSwipeLeft();
      } else {
        onSwipeRight();
      }
    }
  };

  const onTouchCancel = () => {
    startXRef.current = null;
    startYRef.current = null;
    lockedOutRef.current = false;
  };

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}
