import { Link, NavLink, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { api, messageOf } from '../api';
import { Brand } from './Brand';
import { Dropdown } from './ui';
import { Icon, type IconName } from './Icon';
import { SlidingIndicator } from './SlidingIndicator';
import { MobileNavigation } from './MobileNavigation';
import { useLocation } from 'react-router-dom';
import type { User } from '../../../shared/validation';
import s from './layout.module.css';
const nav: [string, string, IconName][] = [
  ['/dashboard', 'Обзор', 'grid'],
  ['/employees', 'Сотрудники', 'users'],
  ['/projects', 'Проекты', 'brief'],
  ['/ui-kit', 'UI Kit', 'kit'],
];
export function Layout({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [error, setError] = useState('');
  const [cache, setCache] = useState(() => new Map<string, unknown>());
  const location = useLocation();
  async function logout() {
    try {
      await api('/auth/logout', {});
      onLogout();
    } catch (e) {
      setError(messageOf(e));
    }
  }
  return (
    <>
      <header className={s.header}>
        <div className={s.bar}>
          <Link aria-label="ЭРС Групп — обзор" to="/dashboard">
            <Brand />
          </Link>
          <SlidingIndicator
            active={location.pathname}
            className={s.navigation + ' ' + s.topNavigation}
            label="Разделы портала"
          >
            {nav.map(([url, label, icon]) => (
              <NavLink key={url} to={url} className={({ isActive }) => (isActive ? s.active : '')}>
                <Icon name={icon} size={16} />
                {label}
              </NavLink>
            ))}
          </SlidingIndicator>
          <Dropdown
            label={
              <>
                <span className={s.avatar}>{user.email[0].toLocaleUpperCase('ru')}</span>
                <span className={s.email}>{user.email}</span>
              </>
            }
          >
            <span className={s.menuEmail} title={user.email}>
              {user.email}
            </span>
            <button onClick={logout}>
              <Icon name="logout" />
              Выйти
            </button>
          </Dropdown>
        </div>
      </header>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <main className={s.content}>
        <Outlet context={{ cache, invalidate: () => setCache(new Map()) }} />
      </main>
      <MobileNavigation items={nav} active={location.pathname} />
    </>
  );
}
