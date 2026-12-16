import { Link } from 'react-router-dom';
import { Icon } from '../Icon';
import type { ReactNode } from 'react';
import s from './admin.module.css';
export function Breadcrumbs({
  links,
  current,
}: {
  links: readonly { label: string; to: string }[];
  current: string;
}) {
  return (
    <nav aria-label="Путь к разделу">
      <ol className={s.crumbs}>
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to}>{link.label}</Link>
            <span aria-hidden="true">/</span>
          </li>
        ))}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
export function Steps({ labels, current }: { labels: readonly string[]; current: number }) {
  return (
    <ol className={s.steps}>
      {labels.map((label, i) => (
        <li key={label} aria-current={current === i ? 'step' : undefined} data-done={i < current}>
          <span aria-hidden="true">{i < current ? <Icon name="check" size={14} /> : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
export function Accordion({ items }: { items: readonly { title: string; content: ReactNode }[] }) {
  return (
    <div className={s.accordion}>
      {items.map((item) => (
        <details key={item.title}>
          <summary>
            {item.title}
            <Icon name="chevron" size={16} />
          </summary>
          <div>{item.content}</div>
        </details>
      ))}
    </div>
  );
}
