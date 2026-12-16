import { PrismaLibSql } from '@prisma/adapter-libsql';
import { PrismaClient } from '../generated/client.js';
import { databaseUrl } from './config.js';
export const db = new PrismaClient({ adapter: new PrismaLibSql({ url: databaseUrl }) });
