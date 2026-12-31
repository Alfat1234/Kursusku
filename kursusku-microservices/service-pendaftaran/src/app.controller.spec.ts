import { Test } from '@nestjs/testing';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma.service.js';

describe('AppService', () => {
  it('limits participant registration queries to that participant', async () => {
    const registrations = [{ id: 8, pesertaId: 3, kursusId: 12 }];
    const findMany = vi.fn().mockResolvedValue(registrations);
    const prisma = { pendaftaran: { findMany } };
    const module = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    await expect(module.get(AppService).findAll(3, false)).resolves.toEqual(
      registrations,
    );
    expect(findMany).toHaveBeenCalledWith({
      where: { pesertaId: 3 },
      orderBy: { createdAt: 'desc' },
    });
  });
});
