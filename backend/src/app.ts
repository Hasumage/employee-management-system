import express from 'express';
import type { ErrorRequestHandler } from 'express';
import { resolve } from 'node:path';
import { auth } from './auth.js';
import { directory } from './directory.js';
export const app = express();
app.disable('x-powered-by');
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', (req, res, next) => {
  // Этот заголовок требует CORS preflight для запросов с другого origin. Сервер не разрешает CORS.
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    (req.get('X-Portal-Request') !== '1' || req.get('Sec-Fetch-Site') === 'cross-site')
  ) {
    res.status(403).json({ message: 'Запрос отклонён. Откройте портал в браузере' });
    return;
  }
  next();
});
app.use(express.json({ limit: '16kb' }));
app.use('/api/auth', auth);
app.use('/api', directory);
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Маршрут не найден' });
});
const assets = resolve('frontend/dist');
app.use(express.static(assets));
app.get('/{*path}', (_req, res) => {
  res.sendFile(resolve(assets, 'index.html'));
});
const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    res.status(400).json({ message: 'Некорректное тело запроса' });
    return;
  }
  res.status(500).json({ message: 'Не удалось выполнить запрос. Попробуйте ещё раз' });
};
app.use(handleError);
