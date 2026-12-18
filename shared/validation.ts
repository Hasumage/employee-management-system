export const employeeLabels = {
  fullName: 'ФИО',
  position: 'Должность',
  department: 'Отдел',
} as const;
export type EmployeeInput = Record<keyof typeof employeeLabels, string>;
export type Employee = EmployeeInput & { id: number };
export type Department = { id: number; name: string; employeeCount: number };
export type User = { id: number; email: string };
export type Credentials = { email: string; password: string };
export type Errors = Record<string, string>;
export const projectStatuses = {
  planning: 'Планирование',
  active: 'В работе',
  paused: 'Приостановлен',
  completed: 'Завершён',
} as const;
export type ProjectStatus = keyof typeof projectStatuses;
export type ProjectInput = {
  name: string;
  site: string;
  status: ProjectStatus;
  startDate: string;
  dueDate: string;
  leadId: number | null;
};
export type ProjectTask = { id: number; projectId: number; title: string; done: boolean };
export type Project = ProjectInput & {
  id: number;
  lead: { id: number; fullName: string } | null;
  tasks: ProjectTask[];
};
function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
export function validateCredentials(input: unknown) {
  const data = record(input);
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  const password = typeof data.password === 'string' ? data.password : '';
  const errors: Errors = {};
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email))
    errors.email = 'Введите корректный адрес почты';
  if (!password.trim() || Array.from(password).length < 8)
    errors.password = 'Введите пароль длиной от 8 символов';
  else if (password.length > 256) errors.password = 'Пароль должен содержать не более 256 символов';
  return { value: { email, password }, errors };
}
export function validateEmployee(input: unknown) {
  const data = record(input);
  const value: EmployeeInput = { fullName: '', position: '', department: '' };
  const errors: Errors = {};
  for (const key of Object.keys(employeeLabels) as (keyof EmployeeInput)[]) {
    const raw = data[key];
    value[key] = typeof raw === 'string' ? raw.trim().normalize('NFC') : '';
    if (!value[key]) errors[key] = 'Заполните поле «' + employeeLabels[key] + '»';
    else if (value[key].length > 150) errors[key] = 'Введите не более 150 символов';
  }
  return { value, errors };
}
export function validateDepartment(input: unknown) {
  const data = record(input);
  const name = typeof data.name === 'string' ? data.name.trim().normalize('NFC') : '';
  const errors: Errors = {};
  if (!name || name.length > 150) errors.name = 'Укажите название отдела до 150 символов';
  return { value: { name }, errors };
}
export function validateProject(input: unknown) {
  const data = record(input);
  const errors: Errors = {};
  const name = typeof data.name === 'string' ? data.name.trim().normalize('NFC') : '';
  const site = typeof data.site === 'string' ? data.site.trim().normalize('NFC') : '';
  const status = data.status;
  const startDate = typeof data.startDate === 'string' ? data.startDate : '';
  const dueDate = typeof data.dueDate === 'string' ? data.dueDate : '';
  const leadId = data.leadId == null || data.leadId === '' ? null : Number(data.leadId);
  if (!name || name.length > 120) errors.name = 'Укажите название до 120 символов';
  if (!site || site.length > 120) errors.site = 'Укажите объект до 120 символов';
  if (typeof status !== 'string' || !(status in projectStatuses))
    errors.status = 'Выберите этап проекта';
  const validDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  if (!validDate(startDate)) errors.startDate = 'Укажите дату начала';
  if (!validDate(dueDate)) errors.dueDate = 'Укажите срок завершения';
  if (validDate(startDate) && validDate(dueDate) && dueDate < startDate)
    errors.dueDate = 'Срок не может быть раньше даты начала';
  if (leadId !== null && (!Number.isSafeInteger(leadId) || leadId <= 0))
    errors.leadId = 'Выберите сотрудника';
  return {
    value: { name, site, status: status as ProjectStatus, startDate, dueDate, leadId },
    errors,
  };
}
export function validateProjectTask(input: unknown) {
  const data = record(input);
  const title = typeof data.title === 'string' ? data.title.trim().normalize('NFC') : '';
  return {
    value: { title },
    errors: !title || title.length > 120 ? { title: 'Укажите задачу до 120 символов' } : {},
  };
}
