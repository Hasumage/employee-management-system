import type { ReactNode } from 'react';
import { Icon } from '../Icon';
import s from './admin.module.css';
export function Notice({
  title,
  children,
  tone = 'info',
  onDismiss,
}: {
  title: string;
  children?: ReactNode;
  tone?: 'info' | 'success' | 'warning' | 'error';
  onDismiss?: () => void;
}) {
  return (
    <div role="status" className={s.notice} data-tone={tone}>
      <div>
        <strong>{title}</strong>
        {children && <p>{children}</p>}
      </div>
      {onDismiss && (
        <button type="button" aria-label={'Скрыть: ' + title} onClick={onDismiss}>
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}
export function Progress({ label, value }: { label: string; value: number }) {
  return (
    <label className={s.progress}>
      <span>
        {label}
        <b>{value}%</b>
      </span>
      <progress max={100} value={value} />
    </label>
  );
}
export function Skeleton({ label }: { label: string }) {
  return (
    <div className={s.skeleton} role="status" aria-label={label}>
      <i />
      <i />
      <i />
    </div>
  );
}
export function EmptyState({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className={s.empty}>
      <Icon name="search" size={24} />
      <strong>{title}</strong>
      {action}
    </div>
  );
}
