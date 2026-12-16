import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { Toast } from '../components/ui';
import { ActionExamples } from './kit/ActionExamples';
import { DataExamples } from './kit/DataExamples';
import { FeedbackExamples } from './kit/FeedbackExamples';
import { FormExamples } from './kit/FormExamples';
import { NavigationExamples } from './kit/NavigationExamples';
import s from './kit/kit.module.css';
const groups = [
  { id: 'data', label: 'Данные и таблицы', icon: 'grid', Examples: DataExamples },
  { id: 'forms', label: 'Поля и выбор', icon: 'edit', Examples: FormExamples },
  { id: 'navigation', label: 'Навигация', icon: 'kit', Examples: NavigationExamples },
  { id: 'actions', label: 'Действия и окна', icon: 'up', Examples: ActionExamples },
  { id: 'feedback', label: 'Обратная связь', icon: 'check', Examples: FeedbackExamples },
] satisfies {
  id: string;
  label: string;
  icon: IconName;
  Examples: React.ComponentType<{ notify: (text: string) => void }>;
}[];
export function Kit() {
  const [params] = useSearchParams();
  const group = groups.find((g) => g.id === params.get('group')) ?? groups[0];
  const [toast, setToast] = useState('');
  const closeToast = useCallback(() => setToast(''), []);
  return (
    <section className="page">
      <div className={s.heading}>
        <h1>UI Kit</h1>
        <p>Интерактивные примеры на демонстрационных данных.</p>
      </div>
      <div className={s.layout}>
        <nav className={s.sidebar} aria-label="Группы компонентов">
          {groups.map((item) => (
            <Link
              aria-current={group === item ? 'page' : undefined}
              key={item.id}
              to={'?group=' + item.id}
            >
              <Icon name={item.icon} size={17} />
              {item.label}
            </Link>
          ))}
        </nav>
        <section className={s.content} aria-labelledby="kit-group">
          <h2 id="kit-group">{group.label}</h2>
          <div className={s.grid+' routeEnter'} key={group.id}>
            <group.Examples notify={setToast} />
          </div>
        </section>
      </div>
      {toast && <Toast text={toast} onClose={closeToast} />}
    </section>
  );
}
