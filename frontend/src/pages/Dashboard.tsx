import { Link } from 'react-router-dom';
import type { Employee } from '../../../shared/validation';
import { useResource } from '../api';
import { Card, LoadState, Tooltip } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { EmployeeTable } from './Employees';
import { Skeleton } from '../components/admin/Feedback';
function distribution(data: Employee[], key: 'department' | 'position') {
  const counts = new Map<string, number>();
  for (const person of data) {
    const label = person[key];
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return Array.from(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'));
}
export function Dashboard() {
  const { data, error, retry } = useResource<Employee[]>('/employees');
  if (!data)
    return (
      <section className="page">
        <div className="overviewTitle">
          <h1>Обзор команды</h1>
        </div>
        {error ? (
          <LoadState error={error} retry={retry} />
        ) : (
          <div className="overviewGrid dashboardPending">
            <Link to="/employees" className="directoryCover">
              <span className="coverLink">
                <Icon name="up" size={18} />
              </span>
              <h2>
                Справочник
                <br />
                сотрудников
              </h2>
            </Link>
            <Card className="chart">
              <div className="chartHeading">
                <h2>По отделам</h2>
                <Link to="/departments" className="textLink">
                  Управлять <Icon name="arrow" size={15} />
                </Link>
              </div>
              <Skeleton label="Загрузка отделов" />
            </Card>
            <Card className="chart">
              <h2>По должностям</h2>
              <Skeleton label="Загрузка должностей" />
            </Card>
          </div>
        )}
      </section>
    );
  const departments = distribution(data, 'department'),
    positions = distribution(data, 'position');
  const metrics: [string, number, IconName][] = [
    ['Сотрудники', data.length, 'users'],
    ['Отделы', departments.length, 'dept'],
    ['Должности', positions.length, 'brief'],
  ];
  const colors = ['#f2cd56', '#373834', '#92968d', '#d5d7cf'];
  const stops: string[] = [];
  let total = 0;
  for (const [, n] of positions) {
    const from = total;
    total += (100 * n) / data.length;
    stops.push(colors[stops.length % colors.length] + ' ' + from + '% ' + total + '%');
  }
  return (
    <section className="page">
      <div className="overviewTitle">
        <h1>Обзор команды</h1>
        <div className="metrics">
          {metrics.map(([label, count, icon]) => (
            <div className="metric" key={label}>
              <strong>{count}</strong>
              <div>
                <Icon name={icon} size={15} />
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="overviewGrid">
        <Link to="/employees" className="directoryCover">
          <span className="coverLink">
            <Icon name="up" size={18} />
          </span>
          <h2>
            Справочник
            <br />
            сотрудников
          </h2>
        </Link>
        <Card className="chart">
          <div className="chartHeading">
            <h2>По отделам</h2>
            <Link to="/departments" className="textLink">
              Управлять <Icon name="arrow" size={15} />
            </Link>
          </div>
          {departments.length === 0 ? (
            <p>Нет сотрудников</p>
          ) : (
            departments.map(([label, n]) => (
              <div className="chartRow" key={label}>
                <div>
                  <Tooltip text={Math.round((100 * n) / data.length) + '% команды'}>
                    {label}
                  </Tooltip>
                  <b>{n}</b>
                </div>
                <div className="track">
                  <i style={{ width: (100 * n) / data.length + '%' }} />
                </div>
              </div>
            ))
          )}
        </Card>
        <Card className="chart">
          <h2>По должностям</h2>
          {positions.length === 0 ? (
            <p>Нет сотрудников</p>
          ) : (
            <>
              <div
                className="ring"
                aria-hidden="true"
                style={{ backgroundImage: 'conic-gradient(' + stops.join(',') + ')' }}
              >
                <span>
                  <Icon name="brief" size={20} />
                </span>
              </div>
              <ul className="legend">
                {positions.map(([label, count], i) => (
                  <li key={label}>
                    <i style={{ background: colors[i % colors.length] }} />
                    <Tooltip text={Math.round((count / data.length) * 100) + '% команды'}>
                      {label}
                    </Tooltip>
                    <b>{count}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>
      <Card className="mobileSummaryTable">
        <div className="tableTitle">
          <h2>Сотрудники</h2>
          <Link className="textLink" to="/employees">
            Все сотрудники <Icon name="arrow" size={16} />
          </Link>
        </div>
        {data.length ? (
          <EmployeeTable employees={data.slice(0, 5)} />
        ) : (
          <p className="count">Справочник пока пуст.</p>
        )}
      </Card>
    </section>
  );
}
