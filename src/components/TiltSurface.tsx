import { useRef, type PointerEvent, type ReactNode } from 'react';

interface TiltSurfaceProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number; // Degrees (keep subtle: 3–6 deg)
  as?: 'div' | 'section';
  ariaLive?: 'polite' | 'off' | 'assertive';
  ariaLabel?: string;
}

/**
 * Pure CSS 3D perspective card tilt with a warm amber cursor-tracking specular sheen.
 * Updates CSS custom properties directly on the DOM node (zero React re-renders per frame).
 * Automatically disabled on touch-only devices and when prefers-reduced-motion is active.
 */
export function TiltSurface({
  children,
  className = '',
  maxTilt = 4,
  as = 'div',
  ariaLive,
  ariaLabel,
}: TiltSurfaceProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const canHoverRef = useRef<boolean | null>(null);

  const isEnabled = () => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (canHoverRef.current === null) {
      canHoverRef.current = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }
    return canHoverRef.current;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !isEnabled()) return;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    const ry = (nx - 0.5) * 2 * maxTilt;
    const rx = (0.5 - ny) * 2 * maxTilt;

    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
    el.dataset.tilting = 'true';
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.dataset.tilting = 'false';
  };

  const Tag = as;
  return (
    <div className="tilt-perspective">
      <Tag
        ref={ref}
        className={`tilt-surface ${className}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-live={ariaLive}
        aria-label={ariaLabel}
      >
        <div className="tilt-sheen" aria-hidden="true" />
        <div className="tilt-content">{children}</div>
      </Tag>
    </div>
  );
}
