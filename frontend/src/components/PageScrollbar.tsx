import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { useLocation } from 'react-router-dom';
import s from './pageScrollbar.module.css';

type Metrics = { max: number; top: number; height: number };

export function PageScrollbar({
  containerRef,
  active = true,
}: {
  containerRef?: RefObject<HTMLElement | null>;
  active?: boolean;
} = {}) {
  const { pathname, search } = useLocation();
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; scroll: number; range: number } | null>(null);
  const [metrics, setMetrics] = useState<Metrics>({ max: 0, top: 0, height: 0 });
  const scrollTop = useCallback(
    () => containerRef?.current?.scrollTop ?? window.scrollY,
    [containerRef],
  );
  const scrollTo = (top: number, behavior?: ScrollBehavior) => {
    if (containerRef?.current) containerRef.current.scrollTo({ top, behavior });
    else window.scrollTo({ top, behavior });
  };

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const element = track.current;
      if (!element) return;
      const container = containerRef?.current;
      const viewport = container?.clientHeight ?? window.innerHeight;
      const max = Math.max(
        0,
        (container?.scrollHeight ?? document.documentElement.scrollHeight) - viewport,
      );
      const height = element.clientHeight;
      const thumb = Math.min(height, Math.max(42, (viewport / (max + viewport)) * height));
      const top = max ? (scrollTop() / max) * (height - thumb) : 0;
      setMetrics((previous) =>
        previous.max === max && previous.top === top && previous.height === thumb
          ? previous
          : { max, top, height: thumb },
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    const container = containerRef?.current;
    if (container) observer.observe(container);
    else {
      observer.observe(document.body);
      observer.observe(document.documentElement);
    }
    const changes = container ? new MutationObserver(schedule) : null;
    if (container)
      changes?.observe(container, { childList: true, subtree: true, attributes: true });
    const scrollTarget = container ?? window;
    scrollTarget.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.fonts.ready.then(schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      changes?.disconnect();
      scrollTarget.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname, search, containerRef, active, scrollTop]);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !track.current) return;
    const offset = event.clientY - drag.current.y;
    scrollTo(drag.current.scroll + (offset / drag.current.range) * metrics.max);
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    if (!track.current || !metrics.max) return;
    event.preventDefault();
    const range = Math.max(1, track.current.clientHeight - metrics.height);
    if (event.target !== event.currentTarget) {
      drag.current = { y: event.clientY, scroll: scrollTop(), range };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    const rect = track.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientY - rect.top - metrics.height / 2) / range));
    scrollTo(ratio * metrics.max, 'smooth');
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    const viewport = containerRef?.current?.clientHeight ?? window.innerHeight;
    const step = Math.max(48, viewport * 0.12);
    const actions: Record<string, number> = {
      ArrowDown: step,
      ArrowUp: -step,
      PageDown: viewport * 0.8,
      PageUp: -viewport * 0.8,
      Home: -Infinity,
      End: Infinity,
    };
    if (!(event.key in actions)) return;
    event.preventDefault();
    const amount = actions[event.key];
    scrollTo(
      Number.isFinite(amount) ? scrollTop() + amount : amount > 0 ? metrics.max : 0,
      'smooth',
    );
  }
  return (
    <div
      ref={track}
      role="scrollbar"
      aria-label={containerRef ? 'Прокрутка окна' : 'Прокрутка страницы'}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={Math.ceil(metrics.max)}
      aria-valuenow={Math.round(scrollTop())}
      tabIndex={active && metrics.max ? 0 : -1}
      className={containerRef ? s.track + ' ' + s.modalTrack : s.track}
      data-visible={active && metrics.max > 0}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={(event) => {
        drag.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={keyboard}
    >
      <span
        className={s.thumb}
        style={{ height: metrics.height, transform: `translateY(${metrics.top}px)` }}
      />
    </div>
  );
}
