import { Router } from 'express';
import { Prisma } from '../generated/client.js';
import { validateDepartment } from '../../shared/validation.js';
import { db } from './db.js';

export const departments = Router();
const parseId = (raw: string) => {
  const id = Number(raw);
  return /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(id) && id <= 2147483647 ? id : null;
};
const duplicate = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

departments.get('/department-records', async (_req, res) => {
  const [records, groups] = await Promise.all([
    db.department.findMany({ orderBy: { name: 'asc' } }),
    db.employee.groupBy({ by: ['department'], _count: { _all: true } }),
  ]);
  const counts = new Map(groups.map((group) => [group.department, group._count._all]));
  res.json(records.map((record) => ({ ...record, employeeCount: counts.get(record.name) ?? 0 })));
});

departments.post('/department-records', async (req, res) => {
  const { value, errors } = validateDepartment(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте название отдела', errors });
    return;
  }
  try {
    const record = await db.department.create({ data: value });
    res.status(201).json({ ...record, employeeCount: 0 });
  } catch (error) {
    if (duplicate(error)) {
      res.status(409).json({
        message: 'Такой отдел уже существует',
        errors: { name: 'Укажите другое название' },
      });
      return;
    }
    throw error;
  }
});

departments.param('departmentId', (req, res, next, raw: string) => {
  const id = parseId(raw);
  if (!id) {
    res.status(400).json({ message: 'Некорректный номер отдела' });
    return;
  }
  res.locals.departmentId = id;
  next();
});

departments.get('/department-records/:departmentId', async (_req, res) => {
  const record = await db.department.findUniqueOrThrow({ where: { id: res.locals.departmentId } });
  const employeeCount = await db.employee.count({ where: { department: record.name } });
  res.json({ ...record, employeeCount });
});

departments.put('/department-records/:departmentId', async (req, res) => {
  const { value, errors } = validateDepartment(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте название отдела', errors });
    return;
  }
  try {
    const record = await db.$transaction(async (tx) => {
      const current = await tx.department.findUniqueOrThrow({
        where: { id: res.locals.departmentId },
      });
      const updated = await tx.department.update({ where: { id: current.id }, data: value });
      if (current.name !== value.name)
        await tx.employee.updateMany({
          where: { department: current.name },
          data: { department: value.name },
        });
      return updated;
    });
    const employeeCount = await db.employee.count({ where: { department: record.name } });
    res.json({ ...record, employeeCount });
  } catch (error) {
    if (duplicate(error)) {
      res.status(409).json({
        message: 'Такой отдел уже существует',
        errors: { name: 'Укажите другое название' },
      });
      return;
    }
    throw error;
  }
});

departments.delete('/department-records/:departmentId', async (req, res) => {
  const replacementId = req.body?.replacementId == null ? null : Number(req.body.replacementId);
  if (replacementId !== null && (!Number.isSafeInteger(replacementId) || replacementId <= 0)) {
    res.status(400).json({ message: 'Выберите отдел для перевода сотрудников' });
    return;
  }
  const result = await db.$transaction(async (tx) => {
    const current = await tx.department.findUnique({ where: { id: res.locals.departmentId } });
    if (!current) return 'missing';
    const count = await tx.employee.count({ where: { department: current.name } });
    if (count) {
      if (!replacementId || replacementId === current.id) return 'replacement-required';
      const replacement = await tx.department.findUnique({ where: { id: replacementId } });
      if (!replacement) return 'replacement-required';
      await tx.employee.updateMany({
        where: { department: current.name },
        data: { department: replacement.name },
      });
    }
    await tx.department.delete({ where: { id: current.id } });
    return 'deleted';
  });
  if (result === 'missing') res.status(404).json({ message: 'Отдел больше не существует' });
  else if (result === 'replacement-required')
    res.status(400).json({ message: 'Выберите другой отдел для перевода сотрудников' });
  else res.status(204).end();
});
