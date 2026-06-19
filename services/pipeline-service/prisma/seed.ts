import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding pipeline stages...');

  // Очистка
  await prisma.contractPipeline.deleteMany({});
  await prisma.pipelineStage.deleteMany({});

  const stages = [
    { name: 'New', description: 'Новый договор', order: 0, isSystem: true },
    { name: 'Contacted', description: 'Установлен контакт', order: 1, isSystem: true },
    { name: 'Negotiation', description: 'Переговоры', order: 2, isSystem: true },
    { name: 'PTP', description: 'Обещание платежа', order: 3, isSystem: true },
    { name: 'Payment Pending', description: 'Ожидание платежа', order: 4, isSystem: true },
    { name: 'Paid', description: 'Оплачен', order: 5, isSystem: true },
    { name: 'Overdue', description: 'Просрочен по PTP', order: 6, isSystem: true },
    { name: 'Escalated', description: 'Судебное производство', order: 7, isSystem: true },
  ];

  for (const stage of stages) {
    const created = await prisma.pipelineStage.create({
      data: stage,
    });
    console.log(`Created stage: ${created.name} (order: ${created.order})`);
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
