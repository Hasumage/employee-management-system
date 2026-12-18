import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { validateCredentials, type Errors, type User } from '../../../shared/validation';
import { api, ApiError, messageOf } from '../api';
import { Brand } from '../components/Brand';
import { Button, Input, PasswordInput } from '../components/ui';
import { Icon } from '../components/Icon';
import s from './auth.module.css';
export function AuthPage({
  register,
  onSuccess,
}: {
  register: boolean;
  onSuccess: (user: User) => void;
}) {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [errors, setErrors] = useState<Errors>({}),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false);
  const action = register ? 'Создать аккаунт' : 'Войти';
  async function submit(e: FormEvent) {
    e.preventDefault();
    const checked = validateCredentials({ email, password });
    setErrors(checked.errors);
    setError('');
    if (Object.keys(checked.errors).length) return;
    setLoading(true);
    try {
      const data = await api<{ user: User }>(
        '/auth/' + (register ? 'register' : 'login'),
        checked.value,
      );
      onSuccess(data.user);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length) setErrors(e.errors);
      else setError(messageOf(e));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className={s.shell}>
      <header className={s.header}>
        <Brand />
        <span className={s.portal}>Корпоративный портал</span>
      </header>
      <main className={s.main}>
        <section className={s.cover} aria-label="Справочник сотрудников">
          <h2>
            Справочник
            <br />
            сотрудников<span>.</span>
          </h2>
        </section>
        <section className={s.formPanel}>
          <form noValidate onSubmit={submit} className={s.form + ' routeEnter'}>
            <div className={s.heading}>
              <span className={s.lock}>
                <Icon name={register ? 'user' : 'lock'} size={21} />
              </span>
              <h1>{register ? 'Регистрация' : 'Вход в портал'}</h1>
              <p>
                {register
                  ? 'Создайте аккаунт для доступа к справочнику.'
                  : 'Введите почту и пароль для доступа к справочнику.'}
              </p>
            </div>
            <Input
              label="Электронная почта"
              name="email"
              icon="mail"
              type="email"
              autoComplete="email"
              placeholder="name@company.ru"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />
            <PasswordInput
              label="Пароль"
              name="password"
              placeholder={register ? 'Минимум 8 символов' : 'Введите пароль'}
              autoComplete={register ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            {error && (
              <p className="alert" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" className={s.submit} loading={loading}>
              {action}
              <Icon name="arrow" />
            </Button>
            <p className={s.switchPage}>
              {register ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
              <Link to={register ? '/login' : '/register'}>
                {register ? 'Войти' : 'Зарегистрироваться'}
              </Link>
            </p>
          </form>
        </section>
      </main>
      <footer className={s.footer}>
        <span>© {new Date().getFullYear()} ЭРС Групп</span>
        <span>
          <Icon name="lock" size={14} /> Внутренний портал
        </span>
      </footer>
    </div>
  );
}
