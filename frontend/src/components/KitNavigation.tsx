import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { Modal } from './ui';
import s from './kitNavigation.module.css';

export type KitGroup = { id: string; label: string; icon: IconName };

export function KitNavigation({ groups, active }: { groups: readonly KitGroup[]; active: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={s.dock}
        title="Разделы UI Kit"
        aria-label="Открыть разделы UI Kit"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="kit" size={21} />
        <span aria-hidden="true" className={s.dockMark} />
      </button>
      <Modal
        title="Компоненты"
        open={open}
        onClose={() => setOpen(false)}
        placement="left"
        className={s.drawer}
      >
        <p className={s.intro}>Библиотека интерфейса</p>
        <nav className={s.links} aria-label="Разделы UI Kit">
          {groups.map((item, index) => (
            <Link
              key={item.id}
              to={'?group=' + item.id}
              aria-current={active === item.id ? 'page' : undefined}
              style={{ '--item': index } as CSSProperties}
              onClick={() => setOpen(false)}
            >
              <span className={s.icon}>
                <Icon name={item.icon} size={19} />
              </span>
              <span className={s.label}>{item.label}</span>
            </Link>
          ))}
        </nav>
      </Modal>
    </>
  );
}
