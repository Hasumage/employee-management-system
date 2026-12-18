import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { execFileSync } from 'node:child_process';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

if (!process.env.ERS_TEST_DATABASE) throw new Error('Запустите тесты через npm test');
process.env.DATABASE_URL = 'file:' + process.env.ERS_TEST_DATABASE;
process.env.APP_ORIGIN = 'http://localhost:3000';
const run = (...args: string[]) =>
  execFileSync(process.execPath, args, { env: process.env, stdio: 'pipe' });
let server: Server, origin: string;
let db: typeof import('../src/db.js').db;
before(async () => {
  run('--import', 'tsx', 'scripts/prepare-db.ts');
  run('node_modules/prisma/build/index.js', 'migrate', 'deploy');
  run('--import', 'tsx', 'backend/prisma/seed.ts');
  run('--import', 'tsx', 'backend/prisma/seed.ts');
  const { app } = await import('../src/app.js');
  ({ db } = await import('../src/db.js'));
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  origin = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
});
after(async () => {
  if (server)
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  await db?.$disconnect();
});
function request(
  path: string,
  body?: unknown,
  cookie = '',
  method = body === undefined ? 'GET' : 'POST',
) {
  return fetch(origin + '/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Portal-Request': '1', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const cookieOf = (res: Response) => res.headers.get('set-cookie')!.split(';')[0];
test('Регистрация, проверка данных, вход и завершение сессии', async () => {
  const credentials = { email: '  Example@Example.test ', password: 'проверка-123' };
  for (const value of [
    { ...credentials, email: 'не-почта' },
    { ...credentials, password: '' },
    { ...credentials, password: '123' },
    { ...credentials, email: 42 },
  ]) {
    assert.equal((await request('/auth/register', value)).status, 400);
  }
  const registered = await request('/auth/register', credentials);
  assert.equal(registered.status, 201);
  const { user } = await registered.json();
  assert.deepEqual(Object.keys(user).sort(), ['email', 'id']);
  assert.equal(user.email, 'example@example.test');
  assert.equal(
    (await request('/auth/register', { ...credentials, email: user.email })).status,
    409,
  );
  assert.equal(
    (await request('/auth/login', { ...credentials, password: 'неправильный' })).status,
    401,
  );
  const login = await request('/auth/login', credentials);
  assert.equal(login.status, 200);
  const cookie = cookieOf(login);
  assert.match(login.headers.get('set-cookie') || '', /HttpOnly/i);
  assert.match(login.headers.get('set-cookie') || '', /SameSite=Lax/i);
  assert.deepEqual((await (await request('/auth/me', undefined, cookie)).json()).user, user);
  assert.equal((await request('/employees', undefined, cookie)).status, 200);
  assert.equal((await request('/auth/logout', {}, cookie)).status, 204);
  assert.equal((await request('/employees', undefined, cookie)).status, 401);
  assert.match(
    (await db.user.findUniqueOrThrow({ where: { id: user.id } })).passwordHash,
    /^\$argon2id\$/,
  );
});
test('Защита API и срок действия сессии', async () => {
  for (const route of ['/employees', '/departments', '/projects'])
    assert.equal((await request(route)).status, 401);
  assert.equal((await request('/employees', {})).status, 401);
  const registered = await request('/auth/register', {
    email: 'expiry@example.test',
    password: 'длинныйпароль',
  });
  const cookie = cookieOf(registered);
  const res = await fetch(origin + '/api/employees', {
    method: 'POST',
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(res.status, 403);
  const { user } = await registered.json();
  await db.session.updateMany({ where: { userId: user.id }, data: { expiresAt: new Date(0) } });
  assert.equal((await request('/employees', undefined, cookie)).status, 401);
});
test('Проекты, задачи, связь с сотрудником и защита API', async () => {
  const cookie = cookieOf(
    await request('/auth/register', { email: 'projects@example.test', password: 'длинныйпароль' }),
  );
  const initial = await (await request('/projects', undefined, cookie)).json();
  assert.equal(initial.length, 3);
  const employee = await (
    await request(
      '/employees',
      { fullName: 'Руководитель Проекта', position: 'Инженер', department: 'Проектный отдел' },
      cookie,
    )
  ).json();
  const data = {
    name: 'Тестовый объект',
    site: 'ПС Тестовая',
    status: 'planning',
    startDate: '2027-01-10',
    dueDate: '2027-05-10',
    leadId: employee.id,
  };
  for (const invalid of [
    { ...data, name: '' },
    { ...data, dueDate: '2026-01-01' },
    { ...data, leadId: 999999 },
  ])
    assert.equal((await request('/projects', invalid, cookie)).status, 400);
  const created = await request('/projects', data, cookie);
  assert.equal(created.status, 201);
  const project = await created.json();
  assert.equal(project.lead.fullName, employee.fullName);
  assert.deepEqual(project.tasks, []);
  const path = '/projects/' + project.id;
  assert.equal((await request(path, { ...data, status: 'active' }, '', 'PUT')).status, 401);
  assert.equal((await request('/projects/abc', data, cookie, 'PUT')).status, 400);
  assert.equal((await request(path, { ...data, status: 'active' }, cookie, 'PUT')).status, 200);
  const task = await (
    await request(path + '/tasks', { title: 'Проверить оборудование' }, cookie)
  ).json();
  assert.equal(task.done, false);
  assert.equal((await request(path + '/tasks', { title: ' ' }, cookie)).status, 400);
  const taskPath = path + '/tasks/' + task.id;
  assert.equal((await request(taskPath, { done: true }, cookie, 'PATCH')).status, 200);
  assert.equal((await request(taskPath, { done: 'true' }, cookie, 'PATCH')).status, 400);
  assert.equal(
    (await (await request('/projects', undefined, cookie)).json()).find(
      (p: { id: number }) => p.id === project.id,
    ).tasks[0].done,
    true,
  );
  assert.equal(
    (await request('/employees/' + employee.id, undefined, cookie, 'DELETE')).status,
    204,
  );
  assert.equal(
    (await (await request('/projects', undefined, cookie)).json()).find(
      (p: { id: number }) => p.id === project.id,
    ).lead,
    null,
  );
  assert.equal((await request(taskPath, undefined, cookie, 'DELETE')).status, 204);
  assert.equal((await request(taskPath, undefined, cookie, 'DELETE')).status, 404);
  assert.equal((await request(path, undefined, cookie, 'DELETE')).status, 204);
  assert.equal((await request(path, undefined, cookie, 'DELETE')).status, 404);
});
test('Демонстрационные записи, поиск, отделы и добавление', async () => {
  const cookie = cookieOf(
    await request('/auth/register', { email: 'directory@example.test', password: 'длинныйпароль' }),
  );
  const list = async (search = '', department = '') =>
    (
      await request('/employees?' + new URLSearchParams({ search, department }), undefined, cookie)
    ).json();
  assert.equal((await list()).length, 5);
  assert.equal((await (await request('/departments', undefined, cookie)).json()).length, 4);
  assert.equal((await list('сОкОлОв'))[0].fullName, 'Соколов Алексей Дмитриевич');
  assert.equal((await list('', 'Проектный отдел')).length, 2);
  assert.equal((await list('орЛОВА', 'Проектный отдел')).length, 1);
  assert.equal((await list('орЛОВА', 'ИТ-отдел')).length, 0);
  const employee = {
    fullName: 'Тестовый Сотрудник',
    department: 'Лаборатория',
    position: 'Техник',
  };
  for (const field of Object.keys(employee))
    for (const value of ['   ', null, 'x'.repeat(151)])
      assert.equal(
        (await request('/employees', { ...employee, [field]: value }, cookie)).status,
        400,
      );
  assert.equal((await request('/employees', employee, cookie)).status, 201);
  assert.equal((await list()).length, 6);
});

test('Чтение, изменение и удаление записей, включая демонстрационные', async () => {
  const cookie = cookieOf(
    await request('/auth/register', { email: 'crud@example.test', password: 'длинныйпароль' }),
  );
  const data = { fullName: 'Тестовая Запись', position: 'Техник', department: 'Лаборатория' };
  const created = await request('/employees', data, cookie);
  assert.equal(created.status, 201);
  const person = await created.json(),
    path = '/employees/' + person.id;
  const changed = { ...data, fullName: 'Новое Имя', department: 'Новый отдел' };
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const body = method === 'PUT' ? changed : undefined;
    assert.equal((await request(path, body, '', method)).status, 401);
    assert.equal((await request('/employees/abc', body, cookie, method)).status, 400);
    if (method !== 'GET') {
      const blocked = await fetch(origin + '/api' + path, { method, headers: { Cookie: cookie } });
      assert.equal(blocked.status, 403);
    }
  }
  assert.equal((await request(path, { ...changed, fullName: ' ' }, cookie, 'PUT')).status, 400);
  assert.deepEqual(await (await request(path, undefined, cookie)).json(), person);
  const saved = await request(path, changed, cookie, 'PUT');
  assert.equal(saved.status, 200);
  assert.deepEqual(await saved.json(), { ...changed, id: person.id });
  assert.deepEqual(await (await request(path, undefined, cookie)).json(), {
    ...changed,
    id: person.id,
  });
  assert.equal((await request(path, undefined, cookie, 'DELETE')).status, 204);
  for (const method of ['GET', 'PUT', 'DELETE'])
    assert.equal(
      (await request(path, method === 'PUT' ? changed : undefined, cookie, method)).status,
      404,
    );
  // Проверяем повторный запуск seed после удаления всех записей в тестовой базе.
  const rows = await (await request('/employees', undefined, cookie)).json();
  for (const row of rows)
    assert.equal((await request('/employees/' + row.id, undefined, cookie, 'DELETE')).status, 204);
  run('--import', 'tsx', 'backend/prisma/seed.ts');
  assert.deepEqual(await (await request('/employees', undefined, cookie)).json(), []);
});

test('Отделы: создание, переименование и удаление с переводом сотрудников', async () => {
  const cookie = cookieOf(
    await request('/auth/register', {
      email: 'departments@example.test',
      password: 'длинныйпароль',
    }),
  );
  assert.equal((await request('/department-records')).status, 401);
  assert.equal((await request('/department-records', { name: 'Лаборатория' })).status, 401);
  assert.equal((await request('/department-records', { name: ' ' }, cookie)).status, 400);
  const created = await request('/department-records', { name: 'Новая лаборатория' }, cookie);
  assert.equal(created.status, 201);
  const department = await created.json();
  assert.equal(department.employeeCount, 0);
  assert.equal(
    (await request('/department-records', { name: 'Новая лаборатория' }, cookie)).status,
    409,
  );
  assert.equal(
    (await request('/department-records/' + department.id, undefined, cookie)).status,
    200,
  );
  const person = await (
    await request(
      '/employees',
      { fullName: 'Новый инженер', position: 'Инженер', department: 'Новая лаборатория' },
      cookie,
    )
  ).json();
  assert.equal(
    (await request('/department-records/' + department.id, undefined, cookie).then((r) => r.json()))
      .employeeCount,
    1,
  );
  const changed = await request(
    '/department-records/' + department.id,
    { name: 'Испытательная лаборатория' },
    cookie,
    'PUT',
  );
  assert.equal(changed.status, 200);
  assert.equal(
    (await (await request('/employees/' + person.id, undefined, cookie)).json()).department,
    'Испытательная лаборатория',
  );
  assert.equal(
    (await request('/department-records/' + department.id, undefined, cookie, 'DELETE')).status,
    400,
  );
  const replacement = (await (await request('/department-records', undefined, cookie)).json()).find(
    (item: { name: string }) => item.name === 'Проектный отдел',
  );
  assert.equal(
    (
      await request(
        '/department-records/' + department.id,
        { replacementId: replacement.id },
        cookie,
        'DELETE',
      )
    ).status,
    204,
  );
  assert.equal(
    (await (await request('/employees/' + person.id, undefined, cookie)).json()).department,
    'Проектный отдел',
  );
  assert.equal(
    (await request('/department-records/' + department.id, undefined, cookie)).status,
    404,
  );
});
