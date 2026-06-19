import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding users...');

  // Очистка существующих токенов и пользователей
  await prisma.refreshToken.deleteMany({});
  await prisma.user.deleteMany({});

  const passwordHash = await bcrypt.hash('password123', 10);

  const users = [
    {
      email: 'admin@crm.local',
      firstName: 'Admin',
      lastName: 'System',
      role: Role.ADMIN,
      passwordHash,
      isActive: true,
    },
    {
      email: 'manager@crm.local',
      firstName: 'Manager',
      lastName: 'Office',
      role: Role.MANAGER,
      passwordHash,
      isActive: true,
    },
    {
      email: 'collector1@crm.local',
      firstName: 'CollectorOne',
      lastName: 'Field',
      role: Role.COLLECTOR,
      passwordHash,
      isActive: true,
    },
    {
      email: 'collector2@crm.local',
      firstName: 'CollectorTwo',
      lastName: 'Desk',
      role: Role.COLLECTOR,
      passwordHash,
      isActive: true,
    },
  ];

  for (const user of users) {
    const created = await prisma.user.create({
      data: user,
    });
    console.log(`Created user: ${created.email} (ID: ${created.id})`);
  }

  console.log('Seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
