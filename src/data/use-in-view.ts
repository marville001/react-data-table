import { useEffect, useRef, useState } from "react";

/**
 * Calls `onEnter` each time the returned ref's element scrolls into view.
 * `root` is the scrolling container (null for the viewport). Used for the
 * infinite-scroll sentinel.
 */
export function useInView<T extends Element>(
  onEnter: () => void,
  {
    root = null,
    rootMargin = "200px",
    enabled = true,
  }: { root?: Element | null; rootMargin?: string; enabled?: boolean } = {},
) {
  const [element, setElement] = useState<T | null>(null);
  const callback = useRef(onEnter);

  useEffect(() => {
    callback.current = onEnter;
  }, [onEnter]);

  useEffect(() => {
    if (!element || !enabled || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) callback.current();
      },
      { root, rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, enabled, root, rootMargin]);

  return setElement;
}
