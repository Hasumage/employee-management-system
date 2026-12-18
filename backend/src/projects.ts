import { Router } from 'express';
import { validateProject, validateProjectTask } from '../../shared/validation.js';
import { db } from './db.js';

export const projects = Router();
const detail = {
  lead: { select: { id: true, fullName: true } },
  tasks: { orderBy: { id: 'asc' as const } },
};
function parseId(raw: string) {
  const id = Number(raw);
  return /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(id) && id <= 2147483647 ? id : null;
}
projects.get('/projects', async (_req, res) => {
  res.json(
    await db.project.findMany({ include: detail, orderBy: [{ dueDate: 'asc' }, { id: 'asc' }] }),
  );
});
projects.post('/projects', async (req, res) => {
  const { value, errors } = validateProject(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте поля проекта', errors });
    return;
  }
  if (value.leadId && !(await db.employee.findUnique({ where: { id: value.leadId } }))) {
    res.status(400).json({
      message: 'Руководитель не найден',
      errors: { leadId: 'Выберите сотрудника из справочника' },
    });
    return;
  }
  res.status(201).json(await db.project.create({ data: value, include: detail }));
});
projects.param('projectId', (req, res, next, raw: string) => {
  const id = parseId(raw);
  if (!id) {
    res.status(400).json({ message: 'Некорректный номер проекта' });
    return;
  }
  res.locals.projectId = id;
  next();
});
projects.param('taskId', (req, res, next, raw: string) => {
  const id = parseId(raw);
  if (!id) {
    res.status(400).json({ message: 'Некорректный номер задачи' });
    return;
  }
  res.locals.taskId = id;
  next();
});
projects.put('/projects/:projectId', async (req, res) => {
  const { value, errors } = validateProject(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте поля проекта', errors });
    return;
  }
  if (value.leadId && !(await db.employee.findUnique({ where: { id: value.leadId } }))) {
    res.status(400).json({
      message: 'Руководитель не найден',
      errors: { leadId: 'Выберите сотрудника из справочника' },
    });
    return;
  }
  res.json(
    await db.project.update({ where: { id: res.locals.projectId }, data: value, include: detail }),
  );
});
projects.delete('/projects/:projectId', async (_req, res) => {
  await db.project.delete({ where: { id: res.locals.projectId } });
  res.status(204).end();
});
projects.post('/projects/:projectId/tasks', async (req, res) => {
  const { value, errors } = validateProjectTask(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте задачу', errors });
    return;
  }
  const project = await db.project.findUnique({
    where: { id: res.locals.projectId },
    select: { id: true },
  });
  if (!project) {
    res.status(404).json({ message: 'Проект больше не существует' });
    return;
  }
  res.status(201).json(await db.projectTask.create({ data: { ...value, projectId: project.id } }));
});
projects.patch('/projects/:projectId/tasks/:taskId', async (req, res) => {
  if (typeof req.body?.done !== 'boolean') {
    res.status(400).json({ message: 'Укажите состояние задачи' });
    return;
  }
  const where = { id: res.locals.taskId, projectId: res.locals.projectId };
  const result = await db.projectTask.updateMany({ where, data: { done: req.body.done } });
  if (!result.count) {
    res.status(404).json({ message: 'Задача больше не существует' });
    return;
  }
  res.json(await db.projectTask.findUnique({ where: { id: res.locals.taskId } }));
});
projects.delete('/projects/:projectId/tasks/:taskId', async (_req, res) => {
  const result = await db.projectTask.deleteMany({
    where: { id: res.locals.taskId, projectId: res.locals.projectId },
  });
  if (!result.count) {
    res.status(404).json({ message: 'Задача больше не существует' });
    return;
  }
  res.status(204).end();
});
