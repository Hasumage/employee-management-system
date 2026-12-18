import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api, messageOf } from './api';
import { Layout } from './components/Layout';
import { LoadState } from './components/ui';
import { AuthPage } from './pages/AuthPage';
import { Employees } from './pages/Employees';
import { Dashboard } from './pages/Dashboard';
import { Kit } from './pages/Kit';
import { Projects } from './pages/Projects';
import { Departments } from './pages/Departments';
import type { User } from '../../shared/validation';
export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined),
    [error, setError] = useState(''),
    [attempt, setAttempt] = useState(0);
  const location = useLocation();
  useEffect(() => {
    const controller = new AbortController();
    api<{ user: User | null }>('/auth/me', undefined, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setUser(result.user);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(messageOf(e));
      });
    const logout = () => setUser(null);
    window.addEventListener('session-ended', logout);
    return () => {
      controller.abort();
      window.removeEventListener('session-ended', logout);
    };
  }, [attempt]);
  useEffect(() => {
    const titles: Record<string, string> = {
      '/login': 'Вход',
      '/register': 'Регистрация',
      '/employees': 'Сотрудники',
      '/departments': 'Отделы',
      '/projects': 'Проекты',
      '/dashboard': 'Обзор',
      '/ui-kit': 'UI Kit',
    };
    document.title = (titles[location.pathname] || 'Корпоративный портал') + ' · ЭРС Групп';
  }, [location.pathname]);
  if (user === undefined)
    return (
      <LoadState
        error={error}
        retry={() => {
          setError('');
          setAttempt((v) => v + 1);
        }}
      />
    );
  const inside = location.state?.from;
  const destination =
    typeof inside === 'string' &&
    ['/dashboard', '/employees', '/departments', '/projects', '/ui-kit'].includes(
      inside.split('?')[0],
    )
      ? inside
      : '/dashboard';
  const authPage = (register: boolean) =>
    user ? (
      <Navigate replace to={destination} />
    ) : (
      <AuthPage key={String(register)} register={register} onSuccess={setUser} />
    );
  return (
    <Routes>
      <Route path="/login" element={authPage(false)} />
      <Route path="/register" element={authPage(true)} />
      <Route
        path="/"
        element={
          user ? (
            <Layout user={user} onLogout={() => setUser(null)} />
          ) : (
            <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
          )
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="employees" element={<Employees />} />
        <Route path="departments" element={<Departments />} />
        <Route path="projects" element={<Projects />} />
        <Route path="ui-kit" element={<Kit />} />
        <Route
          path="*"
          element={
            <section className="empty">
              <h1>404</h1>
              <h2>Страница не найдена</h2>
              <Link to="/dashboard">Вернуться к обзору</Link>
            </section>
          }
        />
      </Route>
    </Routes>
  );
}
