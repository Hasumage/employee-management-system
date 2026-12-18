import { useCallback, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  projectStatuses,
  validateProject,
  type Employee,
  type Errors,
  type Project,
  type ProjectInput,
  type ProjectTask,
} from '../../../shared/validation';
import { api, ApiError, messageOf, useResource } from '../api';
import { Icon } from '../components/Icon';
import { ChoiceSelect } from '../components/ChoiceSelect';
import { Button, Dropdown, Input, LoadState, Modal, Toast } from '../components/ui';
import s from './projects.module.css';

const dateLabel = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const formatDate = (value: string, short = false) =>
  (short ? shortDate : dateLabel).format(new Date(value + 'T12:00:00'));
const emptyForm = (): ProjectInput => {
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 30);
  return {
    name: '',
    site: '',
    status: 'planning',
    startDate: start.toISOString().slice(0, 10),
    dueDate: end.toISOString().slice(0, 10),
    leadId: null,
  };
};
type Dialog =
  | { kind: 'create' }
  | { kind: 'edit' | 'delete'; project: Project }
  | { kind: 'task'; task: ProjectTask };

export function Projects() {
  const [params, setParams] = useSearchParams();
  const projects = useResource<Project[]>('/projects');
  const employees = useResource<Employee[]>('/employees');
  const [dialog, setDialog] = useState<Dialog>({ kind: 'create' });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ProjectInput>(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSaving, setTaskSaving] = useState(false);
  const [toast, setToast] = useState('');
  const closeToast = useCallback(() => setToast(''), []);
  const all = projects.data ?? [];
  const selected =
    all.find((project) => project.id === Number(params.get('project'))) ??
    all.find((project) => project.status === 'active') ??
    all[0];
  const mobileDetail = all.some((project) => String(project.id) === params.get('project'));
  const query = (params.get('search') ?? '').trim().toLocaleLowerCase('ru');
  const status = params.get('status') ?? '';
  const filtered = all.filter(
    (project) =>
      (!status || project.status === status) &&
      (!query ||
        `${project.name} ${project.site} ${project.lead?.fullName ?? ''}`
          .toLocaleLowerCase('ru')
          .includes(query)),
  );
  const stageOrder = { active: 0, planning: 1, paused: 2, completed: 3 };
  filtered.sort(
    (a, b) => stageOrder[a.status] - stageOrder[b.status] || a.dueDate.localeCompare(b.dueDate),
  );
  const active = all.filter((project) => project.status === 'active').length;
  const dueSoon = all.filter(
    (project) =>
      project.status !== 'completed' &&
      project.dueDate >= new Date().toISOString().slice(0, 10) &&
      project.dueDate <= new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  ).length;
  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key !== 'project' });
  }
  function show(next: Dialog) {
    setDialog(next);
    setForm(
      next.kind === 'edit'
        ? {
            name: next.project.name,
            site: next.project.site,
            status: next.project.status,
            startDate: next.project.startDate,
            dueDate: next.project.dueDate,
            leadId: next.project.leadId,
          }
        : emptyForm(),
    );
    setErrors({});
    setError('');
    setOpen(true);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError('');
    if (dialog.kind === 'task') {
      if (!selected) return;
      setSaving(true);
      try {
        await api(`/projects/${selected.id}/tasks/${dialog.task.id}`, undefined, {
          method: 'DELETE',
        });
        projects.retry();
        setOpen(false);
        setToast('Задача удалена');
      } catch (reason) {
        setError(messageOf(reason));
      } finally {
        setSaving(false);
      }
      return;
    }
    if (dialog.kind === 'delete') {
      setSaving(true);
      try {
        await api(`/projects/${dialog.project.id}`, undefined, { method: 'DELETE' });
        updateParam('project', '');
        projects.retry();
        setOpen(false);
        setToast('Проект удалён');
      } catch (reason) {
        setError(messageOf(reason));
      } finally {
        setSaving(false);
      }
      return;
    }
    const checked = validateProject(form);
    setErrors(checked.errors);
    if (Object.keys(checked.errors).length) return;
    setSaving(true);
    try {
      const creating = dialog.kind === 'create';
      const project = await api<Project>(
        creating ? '/projects' : `/projects/${dialog.project.id}`,
        checked.value,
        { method: creating ? 'POST' : 'PUT' },
      );
      projects.retry();
      if (creating) updateParam('project', String(project.id));
      setOpen(false);
      setToast(creating ? 'Проект создан' : 'Проект обновлён');
    } catch (reason) {
      if (reason instanceof ApiError) setErrors(reason.errors);
      setError(messageOf(reason));
    } finally {
      setSaving(false);
    }
  }
  async function addTask(event: FormEvent) {
    event.preventDefault();
    if (!selected || taskSaving || !taskTitle.trim()) return;
    setTaskSaving(true);
    setError('');
    try {
      await api(`/projects/${selected.id}/tasks`, { title: taskTitle });
      setTaskTitle('');
      projects.retry();
      setToast('Задача добавлена');
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setTaskSaving(false);
    }
  }
  async function toggleTask(task: ProjectTask) {
    if (!selected) return;
    setError('');
    try {
      await api(
        `/projects/${selected.id}/tasks/${task.id}`,
        { done: !task.done },
        { method: 'PATCH' },
      );
      projects.retry();
    } catch (reason) {
      setError(messageOf(reason));
    }
  }
  const progress = (project: Project) =>
    project.tasks.length
      ? Math.round((project.tasks.filter((task) => task.done).length / project.tasks.length) * 100)
      : 0;
  const listContent = () => (
    <div>
      <div className={s.panelHeading}>
        <h2>Все проекты</h2>
        <span>{filtered.length}</span>
      </div>
      <div className={s.filters}>
        <Input
          label="Поиск"
          icon="search"
          value={params.get('search') ?? ''}
          placeholder="Проект или объект"
          onChange={(event) => updateParam('search', event.target.value)}
        />
        <ChoiceSelect
          label="Этап"
          value={status}
          options={[
            { value: '', label: 'Все этапы' },
            ...Object.entries(projectStatuses).map(([value, label]) => ({ value, label })),
          ]}
          onChange={(value) => updateParam('status', value)}
        />
      </div>
      <div className={s.projectList}>
        {filtered.map((project) => (
          <button
            type="button"
            key={project.id}
            className={s.projectItem}
            data-active={selected?.id === project.id}
            aria-current={selected?.id === project.id ? 'true' : undefined}
            onClick={() => updateParam('project', String(project.id))}
          >
            <span className={s.itemTop}>
              <span className={s.status} data-status={project.status}>
                {projectStatuses[project.status]}
              </span>
              <span className={s.itemDate}>{formatDate(project.dueDate, true)}</span>
            </span>
            <strong>{project.name}</strong>
            <span className={s.site}>{project.site}</span>
            <span className={s.itemBottom}>
              <span className={s.miniTrack}>
                <i style={{ width: progress(project) + '%' }} />
              </span>
              <span>{progress(project)}%</span>
            </span>
          </button>
        ))}
        {!filtered.length && (
          <div className={s.noResults}>Проекты не найдены. Измените поиск или фильтр.</div>
        )}
      </div>
    </div>
  );
  return (
    <section
      className={'page ' + s.projectsPage}
      data-mobile-view={mobileDetail ? 'detail' : 'list'}
    >
      <div className={s.intro}>
        <div>
          <p className={s.eyebrow}>Управление объектами</p>
          <h1>Проекты</h1>
          <p className={s.lead}>Этапы, ответственные и задачи в одном рабочем пространстве.</p>
        </div>
        <Button onClick={() => show({ kind: 'create' })}>
          <Icon name="plus" /> Новый проект
        </Button>
      </div>
      {projects.data ? (
        <>
          <div className={s.metrics}>
            <div>
              <span>Всего проектов</span>
              <strong>{all.length}</strong>
            </div>
            <div>
              <span>В работе</span>
              <strong>{active}</strong>
            </div>
            <div>
              <span>Срок в ближайшие 30 дней</span>
              <strong>{dueSoon}</strong>
            </div>
          </div>
          <div className={s.workspace}>
            <section className={s.listPanel} aria-label="Список проектов">
              {listContent()}
            </section>
            {selected ? (
              <section className={s.detail} aria-label={'Проект ' + selected.name}>
                <button
                  type="button"
                  className={s.mobileBack}
                  onClick={() => updateParam('project', '')}
                >
                  <Icon name="chevron" size={16} /> Все проекты
                </button>
                <div className={s.detailHeader}>
                  <div>
                    <span className={s.status} data-status={selected.status}>
                      {projectStatuses[selected.status]}
                    </span>
                    <h2>{selected.name}</h2>
                    <p>{selected.site}</p>
                  </div>
                  <div className={s.detailActions}>
                    <Button
                      className={s.desktopEdit}
                      variant="secondary"
                      onClick={() => show({ kind: 'edit', project: selected })}
                    >
                      <Icon name="edit" size={16} /> Изменить
                    </Button>
                    <button
                      type="button"
                      className={s.iconButton + ' ' + s.desktopDelete}
                      aria-label="Удалить проект"
                      title="Удалить проект"
                      onClick={() => show({ kind: 'delete', project: selected })}
                    >
                      <Icon name="trash" size={17} />
                    </button>
                    <div className={s.mobileProjectActions}>
                      <Dropdown
                        label={
                          <>
                            <Icon name="more" size={20} />
                            <span className={s.srOnly}>Действия с проектом</span>
                          </>
                        }
                      >
                        <button
                          type="button"
                          onClick={() => show({ kind: 'edit', project: selected })}
                        >
                          <Icon name="edit" size={16} /> Изменить
                        </button>
                        <button
                          type="button"
                          onClick={() => show({ kind: 'delete', project: selected })}
                        >
                          <Icon name="trash" size={16} /> Удалить
                        </button>
                      </Dropdown>
                    </div>
                  </div>
                </div>
                <div className={s.summary}>
                  <div>
                    <span>Начало</span>
                    <strong>{formatDate(selected.startDate)}</strong>
                  </div>
                  <div>
                    <span>Срок</span>
                    <strong>{formatDate(selected.dueDate)}</strong>
                  </div>
                  <div>
                    <span>Руководитель</span>
                    <strong>{selected.lead?.fullName ?? 'Не назначен'}</strong>
                  </div>
                </div>
                <div className={s.progressBlock}>
                  <div>
                    <span>Ход работ</span>
                    <strong>{progress(selected)}%</strong>
                  </div>
                  <div className={s.progressTrack}>
                    <span style={{ width: progress(selected) + '%' }} />
                  </div>
                  <small>
                    {selected.tasks.filter((task) => task.done).length} из {selected.tasks.length}{' '}
                    задач выполнено
                  </small>
                </div>
                <div className={s.tasksHeading}>
                  <h3>Задачи</h3>
                  <span>{selected.tasks.length}</span>
                </div>
                <div className={s.tasks}>
                  {selected.tasks.map((task) => (
                    <div className={s.task} key={task.id}>
                      <button
                        type="button"
                        className={s.taskToggle}
                        aria-pressed={task.done}
                        onClick={() => toggleTask(task)}
                      >
                        <span className={s.taskMark}>
                          {task.done && <Icon name="check" size={14} />}
                        </span>
                        <span>{task.title}</span>
                      </button>
                      <button
                        type="button"
                        className={s.taskDelete}
                        aria-label={'Удалить задачу: ' + task.title}
                        onClick={() => show({ kind: 'task', task })}
                      >
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  ))}
                  {!selected.tasks.length && (
                    <p className={s.emptyTasks}>Добавьте первую задачу проекта.</p>
                  )}
                </div>
                <form className={s.addTask} onSubmit={addTask}>
                  <label htmlFor="new-task">Новая задача</label>
                  <div>
                    <input
                      id="new-task"
                      maxLength={120}
                      value={taskTitle}
                      placeholder="Например, согласовать чертежи"
                      onChange={(event) => setTaskTitle(event.target.value)}
                    />
                    <Button type="submit" disabled={!taskTitle.trim()} loading={taskSaving}>
                      <Icon name="plus" size={16} /> Добавить
                    </Button>
                  </div>
                </form>
                {error && !open && (
                  <p role="alert" className="alert">
                    {error}
                  </p>
                )}
              </section>
            ) : (
              <section className={s.detailEmpty}>
                Создайте первый проект, чтобы начать работу.
              </section>
            )}
          </div>
        </>
      ) : (
        <LoadState error={projects.error} retry={projects.retry} />
      )}
      <Modal
        open={open}
        onClose={() => {
          if (!saving) setOpen(false);
        }}
        title={
          dialog.kind === 'create'
            ? 'Новый проект'
            : dialog.kind === 'edit'
              ? 'Редактировать проект'
              : dialog.kind === 'task'
                ? 'Удалить задачу?'
                : 'Удалить проект?'
        }
      >
        <form className="formStack" onSubmit={save} noValidate>
          {dialog.kind === 'delete' ? (
            <p className="deleteNote">
              Проект <strong>{dialog.project.name}</strong> и все его задачи будут удалены.
            </p>
          ) : dialog.kind === 'task' ? (
            <p className="deleteNote">
              Задача <strong>{dialog.task.title}</strong> будет удалена.
            </p>
          ) : (
            <>
              <Input
                label="Название проекта"
                required
                maxLength={120}
                value={form.name}
                error={errors.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
              <Input
                label="Объект"
                required
                maxLength={120}
                value={form.site}
                error={errors.site}
                onChange={(event) => setForm({ ...form, site: event.target.value })}
              />
              <ChoiceSelect
                label="Этап"
                value={form.status}
                options={Object.entries(projectStatuses).map(([value, label]) => ({
                  value,
                  label,
                }))}
                direction="up"
                onChange={(value) => setForm({ ...form, status: value as ProjectInput['status'] })}
              />
              <div className={s.dateFields}>
                <Input
                  label="Дата начала"
                  type="date"
                  required
                  value={form.startDate}
                  error={errors.startDate}
                  onChange={(event) => setForm({ ...form, startDate: event.target.value })}
                />
                <Input
                  label="Срок завершения"
                  type="date"
                  required
                  value={form.dueDate}
                  error={errors.dueDate}
                  onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
                />
              </div>
              <ChoiceSelect
                label="Руководитель"
                value={String(form.leadId ?? '')}
                options={[
                  { value: '', label: 'Не назначен' },
                  ...(employees.data?.map((employee) => ({
                    value: String(employee.id),
                    label: employee.fullName,
                  })) ?? []),
                ]}
                direction="up"
                onChange={(value) => setForm({ ...form, leadId: value ? Number(value) : null })}
                error={errors.leadId}
              />
            </>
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
              variant={dialog.kind === 'delete' || dialog.kind === 'task' ? 'danger' : 'primary'}
              loading={saving}
            >
              {dialog.kind === 'delete' || dialog.kind === 'task'
                ? 'Удалить'
                : dialog.kind === 'create'
                  ? 'Создать проект'
                  : 'Сохранить'}
            </Button>
          </div>
        </form>
      </Modal>
      {toast && <Toast text={toast} onClose={closeToast} />}
    </section>
  );
}
