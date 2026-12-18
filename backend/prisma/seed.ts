import { db } from '../src/db.js';
const employees = [
  ['Соколов Алексей Дмитриевич', 'Главный инженер', 'Инженерный отдел'],
  ['Орлова Анна Сергеевна', 'Инженер-проектировщик', 'Проектный отдел'],
  ['Волков Дмитрий Андреевич', 'Инженер-проектировщик', 'Проектный отдел'],
  ['Морозова Елена Викторовна', 'Специалист по персоналу', 'Управление персоналом'],
  ['Кузнецов Иван Олегович', 'Системный администратор', 'ИТ-отдел'],
];
try {
  await db.$transaction(async (tx) => {
    for (const name of new Set(employees.map((employee) => employee[2])))
      await tx.department.upsert({ where: { name }, create: { name }, update: {} });
    // AUTOINCREMENT сохраняет последний выданный ID даже после удаления всех сотрудников.
    const used = await tx.$queryRaw<
      { seq: bigint }[]
    >`SELECT seq FROM sqlite_sequence WHERE name='Employee' AND seq > 0`;
    if (!used.length) {
      await tx.employee.createMany({
        data: employees.map(([fullName, position, department]) => ({
          fullName,
          position,
          department,
        })),
      });
    }
    const seededProjects = await tx.$queryRaw<
      { seq: bigint }[]
    >`SELECT seq FROM sqlite_sequence WHERE name='Project' AND seq > 0`;
    if (seededProjects.length) return;
    const lead = await tx.employee.findFirst({ where: { fullName: 'Соколов Алексей Дмитриевич' } });
    const demos = [
      {
        name: 'Модернизация подстанции «Северная»',
        site: 'ПС Северная · 110/35 кВ',
        status: 'active',
        startDate: '2026-10-12',
        dueDate: '2027-03-30',
        leadId: lead?.id ?? null,
        tasks: [
          'Обследование оборудования',
          'Проектная документация',
          'Поставка компонентов',
          'Пусконаладочные работы',
        ],
      },
      {
        name: 'Система АСУ ТП насосной станции',
        site: 'Насосная станция № 4',
        status: 'planning',
        startDate: '2027-01-15',
        dueDate: '2027-06-20',
        leadId: null,
        tasks: ['Техническое задание', 'Схема автоматизации', 'Согласование решения'],
      },
      {
        name: 'Энергоаудит производственной площадки',
        site: 'Площадка «Восток»',
        status: 'completed',
        startDate: '2026-06-01',
        dueDate: '2026-11-28',
        leadId: lead?.id ?? null,
        tasks: ['Сбор исходных данных', 'Инструментальные замеры', 'Итоговый отчёт'],
      },
    ];
    for (const project of demos) {
      const { tasks, ...data } = project;
      await tx.project.create({
        data: {
          ...data,
          tasks: {
            create: tasks.map((title, index) => ({
              title,
              done: project.status === 'completed' || index === 0,
            })),
          },
        },
      });
    }
  });
} finally {
  await db.$disconnect();
}
