import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';
import s from './choiceSelect.module.css';

export type ChoiceOption = { value: string; label: string };

export function ChoiceSelect({
  label,
  value,
  options,
  onChange,
  error,
  placeholder = 'Выберите значение',
  direction = 'down',
}: {
  label: string;
  value: string;
  options: readonly ChoiceOption[];
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  direction?: 'up' | 'down';
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const current = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }
    if (
      (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
      event.target === trigger.current
    ) {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => {
        const items = list.current?.querySelectorAll<HTMLButtonElement>('[role="option"]');
        const selected = Math.max(
          0,
          options.findIndex((option) => option.value === value),
        );
        items?.[selected]?.focus();
      });
    }
    if (
      (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
      list.current?.contains(event.target as Node)
    ) {
      const items = Array.from(list.current.querySelectorAll<HTMLButtonElement>('[role="option"]'));
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      event.preventDefault();
      items[(index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus();
    }
  }
  return (
    <div
      ref={root}
      className={s.root}
      onKeyDown={keyboard}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label id={id + '-label'} htmlFor={id}>
        {label}
      </label>
      <button
        id={id}
        type="button"
        ref={trigger}
        className={s.trigger}
        aria-expanded={open}
        aria-invalid={!!error}
        aria-controls={id + '-list'}
        aria-labelledby={id + '-label ' + id + '-value'}
        aria-describedby={error ? id + '-error' : undefined}
        onClick={() => setOpen(!open)}
      >
        <span id={id + '-value'}>{current?.label ?? placeholder}</span>
        <Icon name="chevron" size={17} />
      </button>
      {open && (
        <div
          id={id + '-list'}
          ref={list}
          className={s.menu}
          data-direction={direction}
          role="listbox"
          aria-label={label}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              <span>{option.label}</span>
              {option.value === value && <Icon name="check" size={16} />}
            </button>
          ))}
        </div>
      )}
      {error && (
        <small id={id + '-error'} className={s.error}>
          {error}
        </small>
      )}
    </div>
  );
}
