import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma.service.js';

describe('AppService', () => {
  it('returns the participant profile for a valid participant id', async () => {
    const participant = {
      id: 1,
      nama: 'Peserta Demo',
      email: 'peserta1@kursusku.local',
      noHp: null,
      jenjangPendidikan: null,
      alamat: null,
      role: 'PESERTA',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    const findUnique = vi.fn().mockResolvedValue(participant);
    const prisma = { peserta: { findUnique } };
    const module = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    await expect(module.get(AppService).findParticipant(1)).resolves.toEqual(
      participant,
    );
    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 1 } }),
    );
  });

  it('throws when a requested participant does not exist', async () => {
    const prisma = {
      peserta: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const module = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    await expect(module.get(AppService).findParticipant(42)).rejects.toThrow(
      NotFoundException,
    );
  });
});
