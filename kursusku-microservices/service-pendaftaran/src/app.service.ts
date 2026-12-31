import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma, StatusPendaftaran } from '@prisma/client';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(pesertaId: number, isAdmin: boolean) {
    return this.prisma.pendaftaran.findMany({
      where: isAdmin ? undefined : { pesertaId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const pendaftaran = await this.prisma.pendaftaran.findUnique({
      where: { id },
    });
    if (!pendaftaran) throw new NotFoundException('Pendaftaran not found');
    return pendaftaran;
  }

  async create(pesertaId: number, kursusId: number) {
    await this.updateCourseQuota(kursusId, 'reserve');

    try {
      return await this.prisma.pendaftaran.create({
        data: { pesertaId, kursusId },
      });
    } catch (error) {
      await this.updateCourseQuota(kursusId, 'release');
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Peserta is already registered for kursus');
      }
      throw error;
    }
  }

  async cancel(id: number, pesertaId: number, isAdmin: boolean) {
    const current = await this.findOne(id);
    if (!isAdmin && current.pesertaId !== pesertaId) {
      throw new NotFoundException('Pendaftaran not found');
    }
    if (current.status === StatusPendaftaran.DIBATALKAN) return current;

    const updated = await this.prisma.pendaftaran.updateMany({
      where: { id, status: StatusPendaftaran.TERDAFTAR },
      data: { status: StatusPendaftaran.DIBATALKAN },
    });
    if (updated.count === 0) return this.findOne(id);

    await this.updateCourseQuota(current.kursusId, 'release');
    return this.findOne(id);
  }

  private async updateCourseQuota(
    kursusId: number,
    action: 'reserve' | 'release',
  ): Promise<void> {
    const baseUrl = (
      process.env.COURSE_SERVICE_URL ?? 'http://localhost:3001'
    ).replace(/\/+$/, '');
    const serviceKey = process.env.SERVICE_API_KEY;
    if (!serviceKey) {
      throw new ServiceUnavailableException('SERVICE_API_KEY is required');
    }

    let response: Response;
    try {
      response = await fetch(
        `${baseUrl}/internal/kursus/${kursusId}/${action}`,
        {
          method: 'POST',
          headers: { 'x-service-key': serviceKey },
        },
      );
    } catch {
      throw new ServiceUnavailableException('Course service is unavailable');
    }

    if (response.ok) return;
    const message = await response.text();
    if (response.status === 404) {
      throw new NotFoundException(message || 'Kursus not found');
    }
    if (response.status === 409) {
      throw new ConflictException(message || 'Kursus has no remaining quota');
    }
    throw new ServiceUnavailableException(
      `Course service returned ${response.status}`,
    );
  }
}
