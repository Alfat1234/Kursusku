import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma.service.js';

describe('AppService', () => {
  it('exposes persisted syllabus content as REST and GraphQL materia', async () => {
    const course = {
      id: 1,
      kode: 'TEST-01',
      judul: 'Kursus Test',
      silabus: 'Materi awal',
      jadwal: 'Senin 19:00',
      kuota: 4,
    };
    const prisma = {
      kursus: { findUnique: vi.fn().mockResolvedValue(course) },
    };
    const module = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    await expect(module.get(AppService).findOne(1)).resolves.toEqual({
      ...course,
      materi: 'Materi awal',
    });
  });

  it('throws when a requested course does not exist', async () => {
    const prisma = {
      kursus: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const module = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    await expect(module.get(AppService).findOne(42)).rejects.toThrow(
      NotFoundException,
    );
  });
});
