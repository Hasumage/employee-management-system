import { useCallback, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { validateDepartment, type Department, type Errors } from '../../../shared/validation';
import { api, ApiError, messageOf, useDirectoryResources, useResource } from '../api';
import { Icon } from '../components/Icon';
import { ChoiceSelect } from '../components/ChoiceSelect';
import { Button, Input, LoadState, Modal, Toast } from '../components/ui';
import s from './departments.module.css';

type Action = { kind: 'create' } | { kind: 'edit' | 'delete'; department: Department };

export function Departments() {
  const { invalidate } = useDirectoryResources();
  const records = useResource<Department[]>('/department-records');
  const [action, setAction] = useState<Action>({ kind: 'create' });
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [replacementId, setReplacementId] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const closeToast = useCallback(() => setToast(''), []);
  const all = records.data ?? [];
  const totalPeople = all.reduce((sum, record) => sum + record.employeeCount, 0);

  function show(next: Action) {
    setAction(next);
    setName(next.kind === 'create' ? '' : next.department.name);
    setReplacementId('');
    setErrors({});
    setError('');
    setOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError('');
    if (action.kind === 'delete') {
      if (action.department.employeeCount && !replacementId) {
        setError('Выберите отдел для перевода сотрудников');
        return;
      }
      setSaving(true);
      try {
        await api(
          `/department-records/${action.department.id}`,
          action.department.employeeCount ? { replacementId: Number(replacementId) } : undefined,
          { method: 'DELETE' },
        );
        invalidate();
        setOpen(false);
        setToast('Отдел удалён');
      } catch (reason) {
        setError(messageOf(reason));
      } finally {
        setSaving(false);
      }
      return;
    }
    const checked = validateDepartment({ name });
    setErrors(checked.errors);
    if (Object.keys(checked.errors).length) return;
    setSaving(true);
    try {
      await api<Department>(
        action.kind === 'create'
          ? '/department-records'
          : `/department-records/${action.department.id}`,
        checked.value,
        { method: action.kind === 'create' ? 'POST' : 'PUT' },
      );
      invalidate();
      setOpen(false);
      setToast(action.kind === 'create' ? 'Отдел создан' : 'Отдел обновлён');
    } catch (reason) {
      if (reason instanceof ApiError) setErrors(reason.errors);
      setError(messageOf(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={'page ' + s.page}>
      <div className={s.intro}>
        <div>
          <h1>Отделы</h1>
          <p>Структура команды и сотрудники в каждом отделе.</p>
        </div>
        <Button onClick={() => show({ kind: 'create' })}>
          <Icon name="plus" size={17} /> Добавить отдел
        </Button>
      </div>
      {records.data ? (
        <>
          <div className={s.summary}>
            <div>
              <strong>{all.length}</strong>
              <span>Отделов</span>
            </div>
            <div>
              <strong>{totalPeople}</strong>
              <span>Сотрудников</span>
            </div>
          </div>
          <div className={s.grid}>
            {all.map((department) => (
              <article className={s.card} key={department.id}>
                <div className={s.cardTop}>
                  <span className={s.cardIcon}>
                    <Icon name="dept" size={21} />
                  </span>
                  <div className={s.actions}>
                    <button
                      type="button"
                      aria-label={'Изменить отдел: ' + department.name}
                      onClick={() => show({ kind: 'edit', department })}
                    >
                      <Icon name="edit" size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={'Удалить отдел: ' + department.name}
                      onClick={() => show({ kind: 'delete', department })}
                    >
                      <Icon name="trash" size={17} />
                    </button>
                  </div>
                </div>
                <h2>{department.name}</h2>
                <div className={s.cardBottom}>
                  <span>
                    {department.employeeCount}{' '}
                    {department.employeeCount === 1
                      ? 'сотрудник'
                      : department.employeeCount >= 2 && department.employeeCount <= 4
                        ? 'сотрудника'
                        : 'сотрудников'}
                  </span>
                  <Link to={'/employees?' + new URLSearchParams({ department: department.name })}>
                    Открыть <Icon name="arrow" size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {!all.length && <p className={s.empty}>Пока нет отделов. Добавьте первый отдел.</p>}
        </>
      ) : (
        <LoadState error={records.error} retry={records.retry} />
      )}
      <Modal
        title={
          action.kind === 'create'
            ? 'Новый отдел'
            : action.kind === 'edit'
              ? 'Изменить отдел'
              : 'Удалить отдел?'
        }
        open={open}
        onClose={() => {
          if (!saving) setOpen(false);
        }}
      >
        <form className="formStack" onSubmit={save} noValidate>
          {action.kind === 'delete' ? (
            <>
              <p className="deleteNote">
                Отдел <strong>{action.department.name}</strong> будет удалён.
                {action.department.employeeCount > 0 &&
                  ` В нём ${action.department.employeeCount} сотрудников — переведите их в другой отдел.`}
              </p>
              {action.department.employeeCount > 0 && (
                <ChoiceSelect
                  label="Перевести сотрудников в"
                  value={replacementId}
                  placeholder="Выберите отдел"
                  options={all
                    .filter((item) => item.id !== action.department.id)
                    .map((item) => ({ value: String(item.id), label: item.name }))}
                  direction="up"
                  onChange={setReplacementId}
                />
              )}
            </>
          ) : (
            <Input
              label="Название отдела"
              required
              maxLength={150}
              value={name}
              error={errors.name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <Button variant="secondary" disabled={saving} onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button
              type="submit"
              variant={action.kind === 'delete' ? 'danger' : 'primary'}
              loading={saving}
              disabled={
                action.kind === 'delete' && action.department.employeeCount > 0 && !replacementId
              }
            >
              {action.kind === 'delete'
                ? 'Удалить отдел'
                : action.kind === 'create'
                  ? 'Создать отдел'
                  : 'Сохранить'}
            </Button>
          </div>
        </form>
      </Modal>
      {toast && <Toast text={toast} onClose={closeToast} />}
    </section>
  );
}
