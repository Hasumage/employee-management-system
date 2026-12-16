export const employeeLabels = {
  fullName: 'ФИО',
  position: 'Должность',
  department: 'Отдел',
} as const;
export type EmployeeInput = Record<keyof typeof employeeLabels, string>;
export type Employee = EmployeeInput & { id: number };
export type User = { id: number; email: string };
export type Credentials = { email: string; password: string };
export type Errors = Record<string, string>;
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
