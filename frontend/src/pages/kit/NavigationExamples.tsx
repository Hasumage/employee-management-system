import { useState } from 'react';
import { Accordion, Breadcrumbs, Steps } from '../../components/admin/Navigation';
import { Button, Card, Tabs } from '../../components/ui';
import s from './kit.module.css';
const stages = ['Параметры', 'Проверка', 'Результат'];
export function NavigationExamples() {
  const [step, setStep] = useState(0),
    [tab, setTab] = useState('Общие');
  return (
    <>
      <Card className={s.wide}>
        <h3>Индикатор этапов</h3>
        <div className={s.stack}>
          <Steps labels={stages} current={step} />
          <p aria-live="polite" className={s.caption}>
            {
              [
                'Выберите параметры отчёта.',
                'Проверьте выбранные параметры.',
                'Предпросмотр отчёта готов.',
              ][step]
            }
          </p>
          <div className="actions">
            <Button variant="secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>
              Назад
            </Button>
            <Button onClick={() => setStep(step === 2 ? 0 : step + 1)}>
              {step === 2 ? 'Начать заново' : 'Далее'}
            </Button>
          </div>
        </div>
      </Card>
      <Card>
        <h3>Хлебные крошки</h3>
        <Breadcrumbs
          links={[
            { label: 'Обзор', to: '/dashboard' },
            { label: 'UI Kit', to: '/ui-kit' },
          ]}
          current="Навигация"
        />
      </Card>
      <Card>
        <h3>Вкладки</h3>
        <div className={s.stack}>
          <Tabs values={['Общие', 'Доступ']} value={tab} onChange={setTab} label="Настройки" />
          <p className={s.caption}>
            {tab === 'Общие'
              ? 'Формат документа и язык отчёта.'
              : 'Права просмотра и редактирования.'}
          </p>
        </div>
      </Card>
      <Card className={s.wide}>
        <h3>Раскрывающиеся разделы</h3>
        <Accordion
          items={[
            { title: 'Параметры отчёта', content: 'Формат, период и состав приложений.' },
            { title: 'История версий', content: 'Первая версия подготовлена для согласования.' },
          ]}
        />
      </Card>
    </>
  );
}
