'use client';

import { useCallback, useEffect, useRef, type RefCallback } from 'react';

const BOTTOM_THRESHOLD_PX = 48;

export function useAutoScroll<T extends HTMLElement = HTMLDivElement>(
  trigger: unknown,
): RefCallback<T> {
  const containerRef = useRef<T | null>(null);
  const isAtBottomRef = useRef(true);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;

    if (!container) return;

    isAtBottomRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight <=
      BOTTOM_THRESHOLD_PX;
  }, []);

  const setContainer = useCallback(
    (node: T | null) => {
      containerRef.current?.removeEventListener('scroll', handleScroll);
      containerRef.current = node;

      if (!node) return;

      node.addEventListener('scroll', handleScroll, { passive: true });
      node.scrollTop = node.scrollHeight;
      isAtBottomRef.current = true;
    },
    [handleScroll],
  );

  useEffect(() => {
    const container = containerRef.current;

    if (!container || !isAtBottomRef.current) return;

    container.scrollTop = container.scrollHeight;
  }, [trigger]);

  return setContainer;
}
