import {
  useEffect,
  useRef,
  useState,
  type ElementType,
  type ReactNode,
} from "react";

/* -------------------------------------------------------
   REVEAL

   Wraps a section and fades/slides it in the moment it
   scrolls into view, using IntersectionObserver (works in
   every current browser, no scroll-timeline support needed).

   - Fires once: after an element has revealed, it stays
     visible even if scrolled back out of view.
   - `delay` lets items in the same row/grid stagger slightly
     instead of popping in all at once.
   - Respects prefers-reduced-motion: the hook still flips
     state (so content always ends up visible), but the CSS
     transition is disabled globally in index.css, so reduced-
     motion users just see the content with no animation.
------------------------------------------------------- */

export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // If the browser has no IntersectionObserver (very old), just
    // show the content immediately rather than leaving it hidden.
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      {
        threshold: 0,
        // A positive bottom margin grows the trigger zone past the
        // actual viewport edge, so this fires while the element is
        // still ~150px below what's visible — the fade finishes
        // right as it scrolls into view, instead of starting only
        // after it's already on screen (which is what left a blank
        // gap before).
        rootMargin: "0px 0px 150px 0px",
      },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? "reveal-visible" : ""} ${className}`}
      style={{ transitionDelay: visible ? `${delay}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}