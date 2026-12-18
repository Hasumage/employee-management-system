import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '../Icon';
import s from './admin.module.css';

export function MultiSelect({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: readonly string[];
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const id = useId();
  const visible = options.filter((option) =>
    option.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')),
  );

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
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
    if (event.key === 'ArrowDown' && event.target === trigger.current) {
      event.preventDefault();
      setOpen(true);
      requestAnimationFrame(() => searchField.current?.focus());
    }
  }

  const count = values.length;
  return (
    <div
      className={s.multiSelect}
      ref={root}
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
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={id + '-panel'}
        aria-labelledby={id + '-label ' + id + '-value'}
        onClick={() => {
          setOpen(!open);
          setSearch('');
        }}
      >
        <span id={id + '-value'} className={s.multiValue}>
          <span>
            {count === 0 ? 'Выберите значения' : count === 1 ? values[0] : `Выбрано: ${count}`}
          </span>
        </span>
        <Icon name="chevron" size={16} />
      </button>
      {open && (
        <div
          id={id + '-panel'}
          className={s.multiPanel}
          role="group"
          aria-labelledby={id + '-label'}
        >
          <div className={s.multiHeader}>
            <strong>Выберите значения</strong>
            <span>
              {count} из {options.length}
            </span>
          </div>
          <div className={s.multiSearch}>
            <Icon name="search" size={16} />
            <input
              ref={searchField}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={'Поиск: ' + label}
              placeholder="Поиск"
            />
          </div>
          <div
            className={s.multiOptions}
            role="listbox"
            aria-label={label}
            aria-multiselectable="true"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
              const items = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'),
              );
              const index = items.indexOf(document.activeElement as HTMLButtonElement);
              event.preventDefault();
              items[
                (index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length
              ]?.focus();
            }}
          >
            {visible.length ? (
              visible.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={values.includes(option)}
                  onClick={() =>
                    onChange(
                      values.includes(option)
                        ? values.filter((value) => value !== option)
                        : [...values, option],
                    )
                  }
                >
                  <span>{option}</span>
                  {values.includes(option) && <Icon name="check" size={17} />}
                </button>
              ))
            ) : (
              <p className={s.multiEmpty}>Совпадений нет</p>
            )}
          </div>
          <div className={s.multiFooter}>
            <button type="button" onClick={() => onChange([])} disabled={count === 0}>
              Очистить
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              Готово
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
