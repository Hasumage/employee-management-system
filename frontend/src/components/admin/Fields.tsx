import { useId } from 'react';
import { Input, Checkbox } from '../ui';
import s from './admin.module.css';
export function TextArea({
  label,
  value,
  onChange,
  limit,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  limit: number;
}) {
  const id = useId();
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        aria-describedby={id + '-count'}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={limit}
      />
      <small id={id + '-count'}>
        {value.length} / {limit}
      </small>
    </div>
  );
}
export function NumberStepper({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}) {
  const id = useId();
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      <div className={s.stepper}>
        <button
          type="button"
          disabled={value <= min}
          aria-label={'Уменьшить: ' + label}
          onClick={() => onChange(value - 1)}
        >
          −
        </button>
        <output id={id} aria-live="polite">
          {value}
        </output>
        <button
          type="button"
          aria-label={'Увеличить: ' + label}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}
type Choices = { label: string; options: readonly string[] };
export function RadioGroup({
  label,
  options,
  value,
  onChange,
}: Choices & { value: string; onChange: (v: string) => void }) {
  const name = useId();
  return (
    <fieldset className={s.group}>
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {option}
        </label>
      ))}
    </fieldset>
  );
}
export function MultiChoice({
  label,
  options,
  values,
  onChange,
}: Choices & { values: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className={s.group}>
      <legend>{label}</legend>
      {options.map((option) => (
        <Checkbox
          key={option}
          label={option}
          checked={values.includes(option)}
          onChange={(e) =>
            onChange(e.target.checked ? [...values, option] : values.filter((v) => v !== option))
          }
        />
      ))}
    </fieldset>
  );
}
type Period = { start: string; end: string };
export function DateRange({
  label,
  value: { start, end },
  onChange,
}: {
  label: string;
  value: Period;
  onChange: (period: Period) => void;
}) {
  const invalid = !!start && !!end && start > end;
  return (
    <fieldset className={s.group}>
      <legend>{label}</legend>
      <div className={s.pair}>
        <Input
          label="С"
          type="date"
          value={start}
          max={end || undefined}
          onChange={(e) => onChange({ start: e.target.value, end })}
        />
        <Input
          label="По"
          type="date"
          value={end}
          min={start || undefined}
          error={invalid ? 'Конец периода раньше начала' : undefined}
          onChange={(e) => onChange({ start, end: e.target.value })}
        />
      </div>
    </fieldset>
  );
}
export function FilePicker({
  label,
  accept,
  onChange,
}: {
  label: string;
  accept?: string;
  onChange: (file: File | null) => void;
}) {
  return (
    <label className={s.field}>
      {label}
      <input type="file" accept={accept} onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
    </label>
  );
}
