import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { Errors } from '../../shared/validation';
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors: Errors = {},
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  body?: unknown,
  options: { signal?: AbortSignal; method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' } = {},
): Promise<T> {
  const { signal, method = body === undefined ? 'GET' : 'POST' } = options;
  let res: Response;
  try {
    res = await fetch('/api' + path, {
      method,
      credentials: 'same-origin',
      headers:
        method === 'GET'
          ? {}
          : {
              'X-Portal-Request': '1',
              ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
            },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('Нет связи с сервером. Проверьте подключение', { cause: error });
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !path.startsWith('/auth/'))
      window.dispatchEvent(new Event('session-ended'));
    throw new ApiError(data.message || 'Не удалось получить данные', res.status, data.errors);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
export function useDirectoryResources() {
  return useOutletContext<{ cache: Map<string, unknown>; invalidate: () => void }>();
}
export function useResource<T>(path: string) {
  const { cache } = useDirectoryResources();
  // Shared views keep their last result visible while a mutation refreshes them.
  const shared = path === '/employees' || path === '/departments' || path === '/projects';
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    path: string;
    cache: Map<string, unknown>;
    attempt: number;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    api<T>(path, undefined, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (shared) cache.set(path, data);
        setState({ path, cache, attempt, data });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        cache.delete(path);
        setState({ path, cache, attempt, error: messageOf(error) });
      });
    return () => controller.abort();
  }, [cache, path, attempt, shared]);
  const result =
    state?.path === path && state.cache === cache && state.attempt === attempt
      ? state
      : { data: cache.get(path) as T | undefined, error: undefined };
  return { data: result.data, error: result.error, retry: () => setAttempt((n) => n + 1) };
}
export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Не удалось выполнить запрос';
