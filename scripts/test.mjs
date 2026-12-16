import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
const dir = mkdtempSync(join(tmpdir(), 'ers-api-'));
try {
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx', '--test', 'backend/test/api.test.ts'],
    { stdio: 'inherit', env: { ...process.env, ERS_TEST_DATABASE: join(dir, 'test.db') } },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  // Windows освобождает все дескрипторы SQLite после завершения тестового процесса.
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
}
