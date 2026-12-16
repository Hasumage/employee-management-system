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
    // AUTOINCREMENT сохраняет последний выданный ID даже после удаления всех сотрудников.
    const used = await tx.$queryRaw<
      { seq: bigint }[]
    >`SELECT seq FROM sqlite_sequence WHERE name='Employee' AND seq > 0`;
    if (used.length) return;
    await tx.employee.createMany({
      data: employees.map(([fullName, position, department]) => ({
        fullName,
        position,
        department,
      })),
    });
  });
} finally {
  await db.$disconnect();
}
