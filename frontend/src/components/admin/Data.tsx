import type { ReactNode } from 'react';
import { Button } from '../ui';
import s from './admin.module.css';

export function SortHeader({
  children,
  descending,
  onToggle,
}: {
  children: ReactNode;
  descending: boolean;
  onToggle: () => void;
}) {
  return (
    <th scope="col" aria-sort={descending ? 'descending' : 'ascending'}>
      <button type="button" className={s.sort} onClick={onToggle}>
        {children}
        <span aria-hidden="true">{descending ? '↓' : '↑'}</span>
      </button>
    </th>
  );
}
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  return (
    <nav className={s.pagination} aria-label="Страницы таблицы">
      <button
        aria-label="Предыдущая страница"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ←
      </button>
      <span aria-live="polite">
        Страница {page} из {pages}
      </span>
      <button
        aria-label="Следующая страница"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        →
      </button>
    </nav>
  );
}
export function SelectionBar({
  count,
  onClear,
  children,
}: {
  count: number;
  onClear: () => void;
  children: ReactNode;
}) {
  return (
    <div className={s.bulk}>
      <span aria-live="polite">Выбрано: {count}</span>
      {children}
      <Button variant="quiet" onClick={onClear}>
        Снять выбор
      </Button>
    </div>
  );
}
export function StatusTag({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'positive' | 'neutral' | 'warning';
}) {
  return (
    <span className={s.status} data-tone={tone}>
      <i aria-hidden="true" />
      {children}
    </span>
  );
}
export function Avatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toLocaleUpperCase('ru');
  return (
    <span className={s.avatar} aria-label={name} role="img">
      {initials}
    </span>
  );
}
export function DetailList({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <dl className={s.details}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Timeline({ events }: { events: readonly { label: string; time: string }[] }) {
  return (
    <ol className={s.timeline}>
      {events.map(({ label, time }) => (
        <li key={label}>
          <span>{label}</span>
          <small>{time}</small>
        </li>
      ))}
    </ol>
  );
}
