import { Router } from 'express';
import argon2 from 'argon2';
import { Prisma } from '../generated/client.js';
import { db } from './db.js';
import { beginSession, currentUser, endSession } from './sessions.js';
import { validateCredentials } from '../../shared/validation.js';
export const auth = Router();
auth.get('/me', async (req, res) => {
  res.json({ user: await currentUser(req) });
});
auth.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.status(204).end();
});
auth.post('/register', async (req, res) => {
  const { value, errors } = validateCredentials(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте поля формы', errors });
    return;
  }
  const passwordHash = await argon2.hash(value.password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  try {
    const user = await beginSession(req, res, {
      create: { email: value.email, passwordHash },
    });
    res.status(201).json({ user });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      res.status(409).json({
        message: 'Этот адрес уже зарегистрирован',
        errors: { email: 'Этот адрес уже зарегистрирован' },
      });
      return;
    }
    throw error;
  }
});
auth.post('/login', async (req, res) => {
  const { value, errors } = validateCredentials(req.body);
  if (Object.keys(errors).length) {
    res.status(400).json({ message: 'Проверьте поля формы', errors });
    return;
  }
  const user = await db.user.findUnique({ where: { email: value.email } });
  if (!user || !(await argon2.verify(user.passwordHash, value.password))) {
    res.status(401).json({ message: 'Неверная почта или пароль' });
    return;
  }
  const account = await beginSession(req, res, { connect: { id: user.id } });
  res.json({ user: account });
});
