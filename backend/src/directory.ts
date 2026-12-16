import { Router } from 'express';
import { Prisma } from '../generated/client.js';
import { validateEmployee } from '../../shared/validation.js';
import { db } from './db.js';
import { currentUser } from './sessions.js';
export const directory = Router();
directory.use(async (req, res, next) => {
  if (!(await currentUser(req))) {
    res.status(401).json({ message: 'Для доступа войдите в аккаунт' });
    return;
  }
  next();
});
directory.get('/departments', async (_req, res) => {
  const groups = await db.employee.groupBy({ by: ['department'] });
  res.json(groups.map((g) => g.department).sort((a, b) => a.localeCompare(b, 'ru')));
});
directory.get('/employees', async (req, res) => {
  const { search = '', department = '' } = req.query;
  if (typeof search !== 'string' || typeof department !== 'string') {
    res.status(400).json({ message: 'Проверьте параметры поиска' });
    return;
  }
  const employees = await db.employee.findMany({
    where: department ? { department } : {},
    orderBy: { id: 'asc' },
  });
  // Стандартный SQLite LIKE не приводит кириллицу к нижнему регистру.
  const fold = (text: string) => text.normalize('NFC').toLocaleLowerCase('ru');
  const query = fold(search.trim());
  res.json(employees.filter((person) => fold(person.fullName).includes(query)));
});
directory.post('/employees', async (req, res) => {
  const { value, errors } = validateEmployee(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте поля формы', errors });
    return;
  }
  res.status(201).json(await db.employee.create({ data: value }));
});

directory.param('id', (req, res, next, raw: string) => {
  const id = Number(raw);
  if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(id) || id > 2147483647) {
    res.status(400).json({ message: 'Некорректный номер записи' });
    return;
  }
  res.locals.employeeId = id;
  next();
});
directory.get('/employees/:id', async (_req, res) => {
  const person = await db.employee.findUniqueOrThrow({ where: { id: res.locals.employeeId } });
  res.json(person);
});
directory.put('/employees/:id', async (req, res) => {
  const { value, errors } = validateEmployee(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте поля формы', errors });
    return;
  }
  res.json(await db.employee.update({ where: { id: res.locals.employeeId }, data: value }));
});
directory.delete('/employees/:id', async (_req, res) => {
  await db.employee.delete({ where: { id: res.locals.employeeId } });
  res.status(204).end();
});
const handleMissing: import('express').ErrorRequestHandler = (error, _req, res, next) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    res.status(404).json({ message: 'Запись больше не существует' });
    return;
  }
  next(error);
};
directory.use(handleMissing);
