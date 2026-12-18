import { useState } from 'react';
import { Card, Checkbox, Input, PasswordInput, Slider, Switch } from '../../components/ui';
import { ChoiceSelect } from '../../components/ChoiceSelect';
import {
  DateRange,
  FilePicker,
  MultiChoice,
  NumberStepper,
  RadioGroup,
  TextArea,
} from '../../components/admin/Fields';
import s from './kit.module.css';
import { MultiSelect } from '../../components/admin/MultiSelect';
export function FormExamples() {
  const [note, setNote] = useState(''),
    [copies, setCopies] = useState(1),
    [format, setFormat] = useState('PDF'),
    [sections, setSections] = useState(['Сводка']),
    [departments, setDepartments] = useState(['Проектный']),
    [department, setDepartment] = useState('Проектный'),
    [scale, setScale] = useState('50'),
    [period, setPeriod] = useState({ start: '', end: '' }),
    [email, setEmail] = useState('example'),
    [file, setFile] = useState<File | null>(null);
  return (
    <>
      <Card>
        <h3>Текстовые поля</h3>
        <div className={s.stack}>
          <Input label="Название отчёта" placeholder="Ежемесячный отчёт" />
          <TextArea label="Комментарий" value={note} onChange={setNote} limit={200} />
          <PasswordInput label="Пароль" autoComplete="new-password" />
        </div>
      </Card>
      <Card>
        <h3>Выбор значений</h3>
        <div className={s.stack}>
          <ChoiceSelect
            label="Отдел"
            value={department}
            options={[
              { value: 'Проектный', label: 'Проектный' },
              { value: 'Инженерный', label: 'Инженерный' },
            ]}
            onChange={setDepartment}
          />
          <MultiSelect
            label="Отделы для рассылки"
            options={['Проектный', 'Инженерный', 'ИТ-отдел', 'Управление персоналом']}
            values={departments}
            onChange={setDepartments}
          />
          <RadioGroup
            label="Формат отчёта"
            options={['PDF', 'CSV', 'XLSX']}
            value={format}
            onChange={setFormat}
          />
          <MultiChoice
            label="Разделы отчёта"
            options={['Сводка', 'Объекты', 'Приложения']}
            values={sections}
            onChange={setSections}
          />
        </div>
      </Card>
      <Card>
        <h3>Числа и параметры</h3>
        <div className={s.stack}>
          <NumberStepper
            label="Количество копий"
            min={1}
            max={10}
            value={copies}
            onChange={setCopies}
          />
          <Slider
            label={'Масштаб: ' + scale + '%'}
            value={scale}
            onChange={(e) => setScale(e.target.value)}
          />
          <Switch label="Компактный вид отчёта" />
          <Checkbox label="Добавить оглавление" />
        </div>
      </Card>
      <Card>
        <h3>Даты и файлы</h3>
        <div className={s.stack}>
          <DateRange label="Период отчёта" value={period} onChange={setPeriod} />
          <FilePicker label="Локальный файл" onChange={setFile} />
          {file && (
            <p role="status" className={s.caption}>
              {file.name} · {new Intl.NumberFormat('ru').format(file.size)} байт
            </p>
          )}
        </div>
      </Card>
      <Card>
        <h3>Состояния поля</h3>
        <div className={s.stack}>
          <Input label="Недоступное поле" disabled value="Черновик" />
          <Input
            label="Поле с ошибкой"
            type="email"
            error={
              /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                ? undefined
                : 'Введите адрес в формате name@example.ru'
            }
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </Card>
    </>
  );
}
