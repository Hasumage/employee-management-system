import s from './layout.module.css';
export function Brand() {
  return (
    <span className={s.brand}>
      <img src="/mark.svg" width="32" height="32" alt="" />
      <span>
        ЭРС <b>Групп</b>
      </span>
    </span>
  );
}
