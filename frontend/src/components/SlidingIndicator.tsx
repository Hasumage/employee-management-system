import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

type Position = { x: number; y: number; width: number; height: number };

export function SlidingIndicator({
  active,
  className,
  children,
  label,
  target,
  dragCenter,
  navProps,
}: {
  active: string;
  className: string;
  children: ReactNode;
  label: string;
  target?: string;
  dragCenter?: number | null;
  navProps?: HTMLAttributes<HTMLElement> & { 'data-preview'?: string };
}) {
  const nav = useRef<HTMLElement>(null);
  const [position, setPosition] = useState<Position | null>(null);

  useLayoutEffect(() => {
    const element = nav.current;
    if (!element) return;
    const measure = () => {
      const current =
        Array.from(element.querySelectorAll<HTMLElement>('[data-indicator-key]')).find(
          (item) => item.dataset.indicatorKey === target,
        ) ?? element.querySelector<HTMLElement>('[aria-current="page"]');
      if (!current) return;
      const parent = element.getBoundingClientRect();
      const rect = current.getBoundingClientRect();
      setPosition({
        x: rect.left - parent.left,
        y: rect.top - parent.top,
        width: rect.width,
        height: rect.height,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [active, target]);

  const style: CSSProperties = position
    ? {
        opacity: 1,
        width: position.width,
        height: position.height,
        transform: `translate3d(${dragCenter === null || dragCenter === undefined ? position.x : dragCenter - position.width / 2}px, ${position.y}px, 0)`,
      }
    : {};

  return (
    <nav {...navProps} ref={nav} className={className} aria-label={label}>
      <span className="slidingIndicator" style={style} aria-hidden="true" />
      {children}
    </nav>
  );
}
