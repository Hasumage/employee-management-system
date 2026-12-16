import { useState } from 'react';
import { Badge, Button, Card, Input, Table } from '../../components/ui';
import {
  Avatar,
  DetailList,
  Pagination,
  SelectionBar,
  SortHeader,
  StatusTag,
  Timeline,
} from '../../components/admin/Data';
import { EmptyState } from '../../components/admin/Feedback';
import s from './kit.module.css';
const initialDocs = [
  'Акт осмотра',
  'Ведомость оборудования',
  'График обслуживания',
  'Инструкция по допуску',
  'План участка',
  'Протокол измерений',
  'Схема подключения',
].map((title, i) => ({ id: i + 1, title, ready: i % 3 === 0 }));
export function DataExamples() {
  const [docs, setDocs] = useState(initialDocs),
    [search, setSearch] = useState(''),
    [descending, setDescending] = useState(false),
    [selected, setSelected] = useState<number[]>([]),
    [page, setPage] = useState(1);
  const filtered = docs
    .filter((d) => d.title.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')))
    .sort((a, b) => (descending ? -1 : 1) * a.title.localeCompare(b.title, 'ru'));
  const pages = Math.ceil(filtered.length / 3);
  const visible = filtered.slice((page - 1) * 3, page * 3);
  const marked = visible.filter((doc) => selected.includes(doc.id)).length;
  function togglePage() {
    const ids = visible.map((doc) => doc.id);
    setSelected((current) =>
      marked === visible.length
        ? current.filter((id) => !ids.includes(id))
        : [...new Set([...current, ...ids])],
    );
  }
  function toggle(id: number) {
    setSelected((current) =>
      current.includes(id) ? current.filter((v) => v !== id) : [...current, id],
    );
  }
  return (
    <>
      <Card className={s.wide}>
        <h3>Таблица документов</h3>
        <div className={s.tableToolbar}>
          <Input
            label="Найти документ"
            icon="search"
            type="search"
            placeholder="Название документа"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelected([]);
              setPage(1);
            }}
          />
          <Badge>Найдено: {filtered.length}</Badge>
        </div>
        {selected.length > 0 && (
          <SelectionBar count={selected.length} onClear={() => setSelected([])}>
            <Button
              variant="secondary"
              onClick={() => {
                setDocs(docs.map((d) => (selected.includes(d.id) ? { ...d, ready: true } : d)));
                setSelected([]);
              }}
            >
              Согласовать
            </Button>
          </SelectionBar>
        )}
        {visible.length ? (
          <>
            <Table
              headers={
                <>
                  <th scope="col">
                    <input
                      type="checkbox"
                      className={s.check}
                      aria-label="Выбрать все строки страницы"
                      checked={marked === visible.length}
                      ref={(node) => {
                        if (node) node.indeterminate = marked > 0 && marked < visible.length;
                      }}
                      onChange={togglePage}
                    />
                  </th>
                  <SortHeader
                    descending={descending}
                    onToggle={() => {
                      setDescending(!descending);
                      setPage(1);
                    }}
                  >
                    Название
                  </SortHeader>
                  <th scope="col">Статус</th>
                </>
              }
            >
              {visible.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <input
                      type="checkbox"
                      className={s.check}
                      checked={selected.includes(doc.id)}
                      onChange={() => toggle(doc.id)}
                      aria-label={'Выбрать: ' + doc.title}
                    />
                  </td>
                  <td>{doc.title}</td>
                  <td>
                    <StatusTag tone={doc.ready ? 'positive' : 'warning'}>
                      {doc.ready ? 'Согласован' : 'На проверке'}
                    </StatusTag>
                  </td>
                </tr>
              ))}
            </Table>
            <Pagination page={page} pages={pages} onChange={setPage} />
          </>
        ) : (
          <EmptyState
            title="Документы не найдены"
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
              >
                Очистить поиск
              </Button>
            }
          />
        )}
      </Card>
      <Card>
        <h3>Карточка записи</h3>
        <div className={s.identity}>
          <Avatar name="Анна Орлова" />
          <strong>Анна Орлова</strong>
        </div>
        <DetailList
          items={[
            ['Отдел', 'Проектный'],
            ['Должность', 'Инженер'],
            ['Проект', 'Подстанция № 4'],
          ]}
        />
      </Card>
      <Card>
        <h3>История изменений</h3>
        <Timeline
          events={[
            { label: 'Документ согласован', time: '14:30' },
            { label: 'Передан на проверку', time: '11:15' },
            { label: 'Создан черновик', time: '09:40' },
          ]}
        />
      </Card>
    </>
  );
}
