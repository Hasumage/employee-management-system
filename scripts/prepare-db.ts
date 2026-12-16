import { mkdirSync, openSync, closeSync } from 'node:fs';
import { dirname } from 'node:path';
import { databasePath } from '../backend/src/config.js';
mkdirSync(dirname(databasePath), { recursive: true });
// migrate deploy требует существующий файл SQLite на некоторых платформах.
closeSync(openSync(databasePath, 'a'));
