import { useState } from 'react';
import { Button, Card, Dropdown, Modal, Switch, Tooltip } from '../../components/ui';
import { ChoiceSelect } from '../../components/ChoiceSelect';
import { Icon } from '../../components/Icon';
import { MultiSelect } from '../../components/admin/MultiSelect';
import s from './kit.module.css';
export function ActionExamples({ notify }: { notify: (message: string) => void }) {
  const [dialog, setDialog] = useState<'confirm' | 'drawer' | null>(null),
    [format, setFormat] = useState('PDF'),
    [columns, setColumns] = useState(['Название', 'Статус']),
    [applied, setApplied] = useState({ density: 'Обычная', summary: true }),
    [draft, setDraft] = useState(applied),
    [saved, setSaved] = useState('PDF');
  async function copyFormat() {
    try {
      await navigator.clipboard.writeText(format);
      notify('Формат скопирован');
    } catch {
      notify('Браузер не разрешил копирование');
    }
  }
  return (
    <>
      <Card className={s.wide}>
        <h3>Кнопки и состояния</h3>
        <div className="actions">
          <Button
            onClick={() => {
              setSaved(format);
              notify('Формат сохранён');
            }}
          >
            Сохранить формат
          </Button>
          <Button variant="secondary" onClick={copyFormat}>
            Скопировать формат
          </Button>
          <Button
            variant="quiet"
            onClick={() => {
              setFormat(saved);
              notify('Выбран сохранённый формат');
            }}
          >
            Отменить выбор
          </Button>
          <Button disabled>Недоступна</Button>
          <Button loading>Сохранение</Button>
        </div>
      </Card>
      <Card>
        <h3>Меню действий</h3>
        <div className={s.menu}>
          <Dropdown label={'Формат: ' + format}>
            {['PDF', 'CSV', 'XLSX'].map((v) => (
              <button key={v} onClick={() => setFormat(v)}>
                {v}
                {format === v && <Icon name="check" size={14} />}
              </button>
            ))}
          </Dropdown>
        </div>
      </Card>
      <Card>
        <h3>Меню с множественным выбором</h3>
        <MultiSelect
          label="Столбцы отчёта"
          options={['Название', 'Статус', 'Отдел', 'Исполнитель']}
          values={columns}
          onChange={setColumns}
        />
      </Card>
      <Card>
        <h3>Контекстная подсказка</h3>
        <Tooltip text="Применяется ко всем строкам текущей выборки">Область действия ⓘ</Tooltip>
      </Card>
      <Card>
        <h3>Диалог подтверждения</h3>
        <Button variant="secondary" onClick={() => setDialog('confirm')}>
          Сбросить настройки примера
        </Button>
      </Card>
      <Card>
        <h3>Боковая панель</h3>
        <div className={s.stack}>
          <p className={s.caption}>
            Плотность: {applied.density.toLocaleLowerCase('ru')}. Сводка{' '}
            {applied.summary ? 'включена' : 'выключена'}.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(applied);
              setDialog('drawer');
            }}
          >
            Настроить представление
          </Button>
        </div>
      </Card>
      <Modal
        open={dialog === 'confirm'}
        onClose={() => setDialog(null)}
        title="Сбросить настройки примера?"
      >
        <p>Будут восстановлены исходный формат и параметры представления.</p>
        <div className="actions">
          <Button variant="secondary" onClick={() => setDialog(null)}>
            Отмена
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setFormat('PDF');
              setSaved('PDF');
              setColumns(['Название', 'Статус']);
              setApplied({ density: 'Обычная', summary: true });
              setDialog(null);
              notify('Настройки сброшены');
            }}
          >
            Сбросить
          </Button>
        </div>
      </Modal>
      <Modal
        open={dialog === 'drawer'}
        placement="side"
        onClose={() => setDialog(null)}
        title="Представление"
      >
        <div className={s.stack}>
          <ChoiceSelect
            label="Плотность"
            value={draft.density}
            options={[
              { value: 'Обычная', label: 'Обычная' },
              { value: 'Компактная', label: 'Компактная' },
            ]}
            onChange={(value) => setDraft({ ...draft, density: value })}
          />
          <Switch
            label="Показывать сводку"
            checked={draft.summary}
            onChange={(e) => setDraft({ ...draft, summary: e.target.checked })}
          />
          <Button
            onClick={() => {
              setApplied(draft);
              setDialog(null);
              notify('Представление обновлено');
            }}
          >
            Применить
          </Button>
        </div>
      </Modal>
    </>
  );
}
