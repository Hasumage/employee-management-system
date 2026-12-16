import { defineConfig } from 'prisma/config';
import { databasePath } from './backend/src/config.js';
export default defineConfig({
  schema: 'backend/prisma/schema.prisma',
  migrations: { path: 'backend/prisma/migrations', seed: 'tsx backend/prisma/seed.ts' },
  datasource: { url: 'file:' + databasePath },
});
