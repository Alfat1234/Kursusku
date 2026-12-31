import bcrypt from 'bcrypt';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required');
}

const password = process.env.SEED_PESERTA_PASSWORD;
if (!password || password.length < 8) {
  throw new Error('SEED_PESERTA_PASSWORD must contain at least 8 characters');
}

const databaseUrl = new URL(connectionString);
if (databaseUrl.protocol !== 'mysql:') {
  throw new Error('DATABASE_URL must use the mysql protocol');
}

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: databaseUrl.hostname,
    port: Number(databaseUrl.port || 3306),
    user: decodeURIComponent(databaseUrl.username),
    password: decodeURIComponent(databaseUrl.password),
    database: decodeURIComponent(databaseUrl.pathname.slice(1)),
  }),
});

try {
  const passwordHash = await bcrypt.hash(password, 12);
  const participant = await prisma.peserta.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      nama: 'Peserta Demo',
      email: (
        process.env.SEED_PESERTA_EMAIL ?? 'peserta1@kursusku.local'
      ).toLowerCase(),
      passwordHash,
      role: 'PESERTA',
    },
    select: { id: true, nama: true, email: true, role: true },
  });

  console.log(
    `Peserta awal tersedia: id=${participant.id}, email=${participant.email}, role=${participant.role}`,
  );
} finally {
  await prisma.$disconnect();
}
