import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type ReactElement,
} from 'react';
import { Icon, type IconName } from './Icon';
import { PageScrollbar } from './PageScrollbar';
import s from './ui.module.css';
export function Button({
  children,
  variant = 'primary',
  loading = false,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      {...p}
      className={[s.button, s[variant], p.className].filter(Boolean).join(' ')}
      disabled={p.disabled || loading}
      aria-busy={loading}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
export function Spinner() {
  return <span className={s.spinner} role="status" aria-label="Загрузка" />;
}
type Field = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  icon?: IconName;
  end?: ReactNode;
};
export function Input({ label, error, icon, end, id, ...props }: Field) {
  const fallback = useId();
  const field = id || fallback;
  return (
    <div className={s.field}>
      <label htmlFor={field}>{label}</label>
      <div className={s.fieldBox}>
        {icon && (
          <i>
            <Icon name={icon} />
          </i>
        )}
        <input
          id={field}
          {...props}
          aria-invalid={!!error}
          aria-describedby={error ? field + '-error' : props['aria-describedby']}
          className={[icon ? s.withIcon : '', end ? s.withEnd : ''].join(' ')}
        />
        {end}
      </div>
      {error && (
        <small id={field + '-error'} className={s.error}>
          {error}
        </small>
      )}
    </div>
  );
}
export function PasswordInput(props: Field) {
  const [visible, set] = useState(false);
  const label = visible ? 'Скрыть пароль' : 'Показать пароль';
  return (
    <Input
      {...props}
      icon="lock"
      type={visible ? 'text' : 'password'}
      end={
        <button
          type="button"
          className={s.end}
          aria-label={label}
          aria-pressed={visible}
          onClick={() => set(!visible)}
        >
          <Icon name={visible ? 'hidden' : 'eye'} />
        </button>
      }
    />
  );
}
export function Checkbox({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={s.toggle}>
      <input {...props} type="checkbox" />
      {label}
    </label>
  );
}
export function Switch({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={s.toggle}>
      <input {...props} className={s.switch} type="checkbox" role="switch" />
      {label}
    </label>
  );
}
export function Slider({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={s.field}>
      {label}
      <input type="range" {...props} />
    </label>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className={s.badge}>{children}</span>;
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={s.card + ' ' + className}>{children}</section>;
}
export function Table({
  headers,
  children,
}: {
  headers: string[] | ReactElement;
  children: ReactNode;
}) {
  return (
    <div className={s.tableWrap}>
      <table>
        <thead>
          <tr>
            {Array.isArray(headers)
              ? headers.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))
              : headers}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const id = useId();
  return (
    <span className={s.tooltip} tabIndex={0} aria-describedby={id}>
      {children}
      <span role="tooltip" id={id}>
        {text}
      </span>
    </span>
  );
}
export function Toast({ text, onClose }: { text: string; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4500);
    return () => clearTimeout(timer);
  }, [text, onClose]);
  return (
    <div className={s.toast} role="status">
      <Icon name="check" />
      {text}
      <button aria-label="Закрыть уведомление" onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  open,
  placement = 'center',
  className = '',
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  placement?: 'center' | 'side' | 'sheet' | 'left';
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
      return;
    }
    const timer = setTimeout(() => el.close(), placement === 'left' ? 360 : 160);
    return () => clearTimeout(timer);
  }, [open, placement]);
  return (
    <dialog
      ref={ref}
      className={s.modal + ' ' + className}
      data-placement={placement}
      data-closing={!open}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <header>
        <h2 id={id}>{title}</h2>
        <button aria-label="Закрыть окно" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      {placement === 'center' ? (
        <>
          <div className={s.modalBody} ref={bodyRef}>
            {children}
          </div>
          <PageScrollbar containerRef={bodyRef} active={open} />
        </>
      ) : (
        children
      )}
    </dialog>
  );
}
export function Dropdown({ label, children }: { label: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  return (
    <details
      className={s.dropdown}
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && ref.current) {
          ref.current.open = false;
          ref.current.querySelector('summary')?.focus();
        }
      }}
    >
      <summary>
        {label}
        <Icon name="chevron" size={16} />
      </summary>
      <div
        onClick={() => {
          if (ref.current) ref.current.open = false;
        }}
      >
        {children}
      </div>
    </details>
  );
}
export function Tabs({
  values,
  value,
  onChange,
  label,
}: {
  values: string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div
      className={s.tabs}
      aria-label={label}
      role="group"
      style={{ gridTemplateColumns: 'repeat(' + values.length + ',1fr)' }}
    >
      <i
        style={{
          width: 100 / values.length + '%',
          transform: 'translateX(' + values.indexOf(value) * 100 + '%)',
        }}
      />
      {values.map((v) => (
        <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
export function LoadState({ error, retry }: { error?: string; retry: () => void }) {
  return (
    <div className={s.load} role="status">
      {error ? (
        <>
          {error}
          <Button variant="secondary" onClick={retry}>
            Повторить запрос
          </Button>
        </>
      ) : (
        <>
          <Spinner />
          Загрузка данных
        </>
      )}
    </div>
  );
}
