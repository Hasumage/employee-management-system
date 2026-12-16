import { useState } from 'react';
import { Button, Card, Slider, Spinner } from '../../components/ui';
import { EmptyState, Notice, Progress, Skeleton } from '../../components/admin/Feedback';
import s from './kit.module.css';
export function FeedbackExamples({ notify }: { notify: (message: string) => void }) {
  const [value, setValue] = useState(65),
    [visible, setVisible] = useState(true),
    [loading, setLoading] = useState(true);
  return (
    <>
      <Card>
        <h3>Сообщения в контексте</h3>
        <div className={s.stack}>
          <Notice title="Изменения сохранены" tone="success" />
          {visible ? (
            <Notice
              title="Заполнены не все поля"
              tone="warning"
              onDismiss={() => setVisible(false)}
            >
              Проверьте обязательные поля формы.
            </Notice>
          ) : (
            <Button variant="secondary" onClick={() => setVisible(true)}>
              Вернуть предупреждение
            </Button>
          )}
          <Notice title="Не удалось прочитать файл" tone="error">
            Проверьте формат документа.
          </Notice>
        </div>
      </Card>
      <Card>
        <h3>Ход выполнения</h3>
        <div className={s.stack}>
          <Progress label="Обработка документа" value={value} />
          <Slider
            label="Значение в примере"
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
          />
        </div>
      </Card>
      <Card>
        <h3>Загрузка содержимого</h3>
        <div className={s.stack}>
          {loading ? (
            <>
              <Spinner />
              <Skeleton label="Загружается карточка документа" />
            </>
          ) : (
            <Notice title="Карточка документа готова" />
          )}
          <Button variant="secondary" onClick={() => setLoading(!loading)}>
            {loading ? 'Завершить загрузку' : 'Повторить загрузку'}
          </Button>
        </div>
      </Card>
      <Card>
        <h3>Всплывающее уведомление</h3>
        <Button variant="secondary" onClick={() => notify('Отчёт добавлен в избранное')}>
          Показать уведомление
        </Button>
      </Card>
      <Card className={s.wide}>
        <h3>Пустое состояние</h3>
        <EmptyState title="По вашему запросу ничего не найдено" />
      </Card>
    </>
  );
}
