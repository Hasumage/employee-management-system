import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { SlidingIndicator } from './SlidingIndicator';
import { Modal } from './ui';
import s from './layout.module.css';

type Item = [url: string, label: string, icon: IconName];
const descriptions = [
  'Показатели команды',
  'Справочник сотрудников',
  'Проекты и задачи',
  'Компоненты интерфейса',
  'Все разделы портала',
];

export function MobileNavigation({ items, active }: { items: Item[]; active: string }) {
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [dragCenter, setDragCenter] = useState<number | null>(null);
  const press = useRef<{
    pointerId: number;
    startX: number;
    index: number;
    engaged: boolean;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClick = useRef(false);
  const allItems: Item[] = [...items, ['/more', 'Ещё', 'more']];
  const menuItems: Item[] = [
    ...items,
    ['/ui-kit?group=data', 'Данные', 'grid'],
    ['/ui-kit?group=forms', 'Поля', 'edit'],
    ['/departments', 'Отделы', 'dept'],
  ];
  const activeKey = moreOpen ? '/more' : active;

  useEffect(() => {
    setPreview(null);
    setDragCenter(null);
    press.current = null;
    if (timer.current) clearTimeout(timer.current);
  }, [active]);

  function indexAt(event: PointerEvent<HTMLElement>) {
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-nav-index]'),
    );
    const x = event.clientX;
    let closest = 0;
    let distance = Infinity;
    buttons.forEach((button, index) => {
      const rect = button.getBoundingClientRect();
      const next = Math.abs(x - (rect.left + rect.width / 2));
      if (next < distance) {
        distance = next;
        closest = index;
      }
    });
    return closest;
  }

  function engage(element: HTMLElement, index: number) {
    const current = press.current;
    if (!current || current.engaged) return;
    current.engaged = true;
    element.setPointerCapture(current.pointerId);
    setPreview(index);
    const rect = element.getBoundingClientRect();
    const button = element.querySelectorAll<HTMLButtonElement>('[data-nav-index]')[index];
    const buttonRect = button.getBoundingClientRect();
    setDragCenter(buttonRect.left + buttonRect.width / 2 - rect.left);
  }

  function centerAt(event: PointerEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const first = event.currentTarget
      .querySelector<HTMLButtonElement>('[data-nav-index="0"]')
      ?.getBoundingClientRect();
    const last = event.currentTarget
      .querySelector<HTMLButtonElement>(`[data-nav-index="${allItems.length - 1}"]`)
      ?.getBoundingClientRect();
    const min = first ? first.left + first.width / 2 - rect.left : 0;
    const max = last ? last.left + last.width / 2 - rect.left : rect.width;
    return Math.max(min, Math.min(max, event.clientX - rect.left));
  }

  function stopTimer() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }

  function choose(index: number) {
    if (index === items.length) setMoreOpen(true);
    else navigate(items[index][0]);
  }

  return (
    <>
      <SlidingIndicator
        active={activeKey}
        target={preview === null ? undefined : allItems[preview][0]}
        dragCenter={dragCenter}
        className={s.navigation + ' ' + s.bottomNavigation}
        label="Нижняя навигация"
        navProps={{
          'data-preview': preview === null ? 'false' : 'true',
          onPointerDown: (event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
              '[data-nav-index]',
            );
            if (!button) return;
            const index = Number(button.dataset.navIndex);
            const element = event.currentTarget;
            press.current = {
              pointerId: event.pointerId,
              startX: event.clientX,
              index,
              engaged: false,
            };
            stopTimer();
            timer.current = setTimeout(() => {
              if (press.current?.pointerId === event.pointerId)
                engage(element, press.current.index);
            }, 320);
          },
          onPointerMove: (event) => {
            const current = press.current;
            if (!current || current.pointerId !== event.pointerId) return;
            const index = indexAt(event);
            if (!current.engaged && Math.abs(event.clientX - current.startX) > 9) {
              stopTimer();
              engage(event.currentTarget, index);
            }
            if (current.engaged) {
              setPreview(index);
              setDragCenter(centerAt(event));
            }
          },
          onPointerUp: (event) => {
            const current = press.current;
            if (!current || current.pointerId !== event.pointerId) return;
            stopTimer();
            if (current.engaged) {
              const index = indexAt(event);
              suppressClick.current = true;
              choose(index);
              setPreview(null);
              setDragCenter(null);
              window.setTimeout(() => {
                suppressClick.current = false;
              }, 0);
            }
            press.current = null;
          },
          onPointerCancel: () => {
            stopTimer();
            press.current = null;
            setPreview(null);
            setDragCenter(null);
          },
          onClickCapture: (event) => {
            if (suppressClick.current) {
              event.preventDefault();
              event.stopPropagation();
              suppressClick.current = false;
            }
          },
          onContextMenu: (event) => event.preventDefault(),
        }}
      >
        {preview !== null && (
          <span
            className={s.navPreview}
            role="status"
            style={{ left: `clamp(78px, ${dragCenter ?? 0}px, calc(100% - 78px))` }}
          >
            <strong>{allItems[preview][1]}</strong>
            <small>{descriptions[preview]}</small>
          </span>
        )}
        {allItems.map(([url, label, icon], index) => (
          <button
            key={url}
            type="button"
            data-nav-index={index}
            data-indicator-key={url}
            aria-label={label}
            aria-current={activeKey === url ? 'page' : undefined}
            aria-expanded={url === '/more' ? moreOpen : undefined}
            data-selected={
              (preview === null ? activeKey === url : preview === index) ? 'true' : 'false'
            }
            onClick={() => choose(index)}
          >
            <Icon name={icon} size={26} />
          </button>
        ))}
      </SlidingIndicator>
      <Modal
        title="Ещё"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        placement="side"
        className={s.moreDrawer}
      >
        <p className={s.moreIntro}>Разделы портала</p>
        <nav className={s.moreLinks} aria-label="Все разделы портала">
          {menuItems.map(([url, label, icon], index) => (
            <Link
              key={url}
              to={url}
              aria-current={url.split('?')[0] === active && !url.includes('?') ? 'page' : undefined}
              style={{ '--item': index } as CSSProperties}
              onClick={() => setMoreOpen(false)}
            >
              <span className={s.moreIcon}>
                <Icon name={icon} size={22} />
              </span>
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </Modal>
    </>
  );
}
