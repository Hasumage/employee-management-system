import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import type { Prisma } from '../generated/client.js';
import { appOrigin } from './config.js';
import { db } from './db.js';
const cookieName = 'ers_session';
const lifetime = 7 * 24 * 60 * 60 * 1000;
const options = {
  httpOnly: true,
  sameSite: 'lax' as const,
  path: '/',
  secure: appOrigin.startsWith('https://'),
};
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
function currentHash(req: Request) {
  const token = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? hash(token) : null;
}
export async function beginSession(
  req: Request,
  res: Response,
  account: Prisma.UserCreateNestedOneWithoutSessionsInput,
) {
  const token = randomBytes(32).toString('base64url');
  const previous = currentHash(req);
  const [, session] = await db.$transaction([
    db.session.deleteMany({
      where: {
        OR: [{ expiresAt: { lte: new Date() } }, ...(previous ? [{ tokenHash: previous }] : [])],
      },
    }),
    db.session.create({
      data: { user: account, tokenHash: hash(token), expiresAt: new Date(Date.now() + lifetime) },
      select: { user: { select: { id: true, email: true } } },
    }),
  ]);
  res.cookie(cookieName, token, { ...options, maxAge: lifetime });
  return session.user;
}
export async function endSession(req: Request, res: Response) {
  const tokenHash = currentHash(req);
  if (tokenHash) await db.session.deleteMany({ where: { tokenHash } });
  res.clearCookie(cookieName, options);
}
export async function currentUser(req: Request) {
  const tokenHash = currentHash(req);
  if (!tokenHash) return null;
  const session = await db.session.findFirst({
    where: { tokenHash, expiresAt: { gt: new Date() } },
    select: { user: { select: { id: true, email: true } } },
  });
  return session?.user ?? null;
}
