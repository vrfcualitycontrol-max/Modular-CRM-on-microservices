import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding/updating pipeline stages...');

  const stages = [
    { name: 'Новый', description: 'Новые договоры', color: '#3b82f6', order: 0, isSystem: true },
    { name: 'Контакт установлен', description: 'Установлен контакт с должником', color: '#a855f7', order: 1, isSystem: true },
    { name: 'Переговоры', description: 'Переговоры в процессе', color: '#eab308', order: 2, isSystem: true },
    { name: 'Обещание платежа', description: 'Получено обещание оплаты (PTP)', color: '#10b981', order: 3, isSystem: true },
    { name: 'Частичная оплата', description: 'Внесена часть долга', color: '#06b6d4', order: 4, isSystem: true },
    { name: 'Проблемный', description: 'Отказ от оплаты или нет контакта', color: '#f97316', order: 5, isSystem: true },
    { name: 'Суд', description: 'Судебное или исполнительное производство', color: '#ef4444', order: 6, isSystem: true },
    { name: 'Закрыт', description: 'Договор полностью закрыт / выплачен', color: '#64748b', order: 7, isSystem: true },
  ];

  for (const stage of stages) {
    const created = await prisma.pipelineStage.upsert({
      where: { name: stage.name },
      update: {
        description: stage.description,
        color: stage.color,
        order: stage.order,
        isSystem: stage.isSystem,
      },
      create: stage,
    });
    console.log(`Upserted stage: ${created.name} (order: ${created.order}, color: ${created.color})`);
  }

  console.log('Seeding stages finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
