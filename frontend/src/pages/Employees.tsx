import { useCallback, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  employeeLabels,
  validateEmployee,
  type Employee,
  type EmployeeInput,
  type Errors,
} from '../../../shared/validation';
import { api, ApiError, messageOf, useResource,useDirectoryResources } from '../api';
import {
  Button,
  Card,
  Input,
  LoadState,
  Modal,
  Select,
  Table,
  Toast,
  Badge,
} from '../components/ui';
import { Icon } from '../components/Icon';
const blank: EmployeeInput = { fullName: '', position: '', department: '' };
type EmployeeAction = { kind: 'edit' | 'delete'; employee: Employee };
type DialogAction = EmployeeAction | { kind: 'create' };
export function EmployeeTable({
  employees,
  onAction,
}: {
  employees: Employee[];
  onAction?: (action: EmployeeAction) => void;
}) {
  return (
    <div className="peopleTable">
      <Table headers={[...Object.values(employeeLabels), ...(onAction ? ['Действия'] : [])]}>
        {employees.map((person) => (
          <tr key={person.id}>
            <td>
              <div className="person">
                <span className="initials" aria-hidden="true">
                  {person.fullName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((s) => Array.from(s)[0])
                    .join('')}
                </span>
                <strong>{person.fullName}</strong>
              </div>
            </td>
            <td>{person.position}</td>
            <td>
              <Badge>{person.department}</Badge>
            </td>
            {onAction && (
              <td>
                <div className="rowActions">
                  {(['edit', 'delete'] as const).map((kind) => {
                    const label = kind === 'edit' ? 'Изменить' : 'Удалить';
                    return (
                      <button
                        key={kind}
                        type="button"
                        className={kind === 'delete' ? 'remove' : ''}
                        title={label}
                        aria-label={label + ' — ' + person.fullName}
                        onClick={() => onAction({ kind, employee: person })}
                      >
                        <Icon name={kind === 'edit' ? 'edit' : 'trash'} size={16} />
                      </button>
                    );
                  })}
                </div>
              </td>
            )}
          </tr>
        ))}
      </Table>
    </div>
  );
}
export function Employees() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '',
    department = params.get('department') || '';
  const {invalidate}=useDirectoryResources();
  const [action, setAction] = useState<DialogAction>({ kind: 'create' }),
    [open, setOpen] = useState(false),
    [form, setForm] = useState(blank),
    [errors, setErrors] = useState<Errors>({}),
    [error, setError] = useState(''),
    [saving, setSaving] = useState(false),
    [toast, setToast] = useState('');
  const clearToast = useCallback(() => setToast(''), []);
  const list = useResource<Employee[]>(
      search || department ? '/employees?' + new URLSearchParams({ search, department }) : '/employees',
    ),
    depts = useResource<string[]>('/departments');
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  function show(next: DialogAction) {
    setAction(next);
    setForm(
      next.kind === 'create'
        ? blank
        : {
            fullName: next.employee.fullName,
            position: next.employee.position,
            department: next.employee.department,
          },
    );
    setErrors({});
    setError('');
    setOpen(true);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError('');
    const { value, errors } = validateEmployee(form);
    if (action.kind !== 'delete') {
      setErrors(errors);
      if (Object.keys(errors).length) return;
    }
    setSaving(true);
    try {
      if (action.kind === 'delete') {
        await api('/employees/' + action.employee.id, undefined, { method: 'DELETE' });
        setToast('Запись удалена · ' + action.employee.fullName);
      } else {
        const creating = action.kind === 'create';
        const person = await api<Employee>(
          creating ? '/employees' : '/employees/' + action.employee.id,
          value,
          { method: creating ? 'POST' : 'PUT' },
        );
        if (creating) setParams({}, { replace: true });
        setToast(
          (creating ? 'Сотрудник добавлен' : 'Изменения сохранены') + ' · ' + person.fullName,
        );
      }
      invalidate();
      setOpen(false);
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.errors);
        if (e.status === 404) invalidate();
      }
      setError(messageOf(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="page">
      <div className="pageTitle">
        <h1>Сотрудники</h1>
        <Button onClick={() => show({ kind: 'create' })}>
          <Icon name="plus" />
          Добавить сотрудника
        </Button>
      </div>
      <Card>
        <div className="filters">
          <Input
            label="Поиск по ФИО"
            icon="search"
            placeholder="Введите имя или фамилию"
            value={search}
            onChange={(e) => filter('search', e.target.value)}
          />
          <Select
            label="Отдел"
            value={department}
            onChange={(e) => filter('department', e.target.value)}
          >
            <option value="">Все отделы</option>
            {[...new Set([...(depts.data || []), ...(department ? [department] : [])])].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </div>
        {depts.error && <LoadState error={depts.error} retry={depts.retry} />}
        {list.data ? (
          <>
            <p className="count" aria-live="polite">
              Найдено сотрудников: <b>{list.data.length}</b>
            </p>
            {list.data.length ? (
              <EmployeeTable employees={list.data} onAction={show} />
            ) : (
              <div className="empty">
                <Icon name="search" size={28} />
                <h2>Сотрудники не найдены</h2>
                {!!(search || department) && (
                  <Button variant="secondary" onClick={() => setParams({})}>
                    Сбросить фильтры
                  </Button>
                )}
              </div>
            )}
          </>
        ) : (
          <LoadState error={list.error} retry={list.retry} />
        )}
      </Card>
      <Modal
        title={
          action.kind === 'create'
            ? 'Новый сотрудник'
            : action.kind === 'edit'
              ? 'Редактирование сотрудника'
              : 'Удалить запись?'
        }
        open={open}
        onClose={() => {
          if (!saving) setOpen(false);
        }}
      >
        <form className="formStack" noValidate onSubmit={save}>
          {action.kind === 'delete' ? (
            <p className="deleteNote">
              Сотрудник <strong>{action.employee.fullName}</strong> будет удалён из справочника.
            </p>
          ) : (
            (Object.keys(blank) as (keyof EmployeeInput)[]).map((key) => (
              <Input
                key={key}
                label={employeeLabels[key]}
                required
                maxLength={150}
                value={form[key]}
                error={errors[key]}
                list={key === 'department' ? 'dept-options' : undefined}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            ))
          )}
          <datalist id="dept-options">
            {depts.data?.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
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
            >
              {action.kind === 'delete'
                ? 'Удалить'
                : action.kind === 'edit'
                  ? 'Сохранить изменения'
                  : 'Добавить'}
            </Button>
          </div>
        </form>
      </Modal>
      {toast && <Toast text={toast} onClose={clearToast} />}
    </section>
  );
}
