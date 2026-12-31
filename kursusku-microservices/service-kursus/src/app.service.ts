import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { PrismaService } from './prisma.service.js';

function withMateri<T extends { silabus: string | null }>(kursus: T) {
  return { ...kursus, materi: kursus.silabus };
}

export class CreateKursusDto {
  @IsString()
  @MinLength(2)
  kode!: string;

  @IsString()
  @MinLength(2)
  judul!: string;

  @IsOptional()
  @IsString()
  deskripsi?: string;

  @IsOptional()
  @IsString()
  pengajar?: string;

  @IsOptional()
  @IsString()
  jadwal?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  kuota?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  harga?: number;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  silabus?: string;
}

export class UpdateKursusDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  kode?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  judul?: string;

  @IsOptional()
  @IsString()
  deskripsi?: string | null;

  @IsOptional()
  @IsString()
  pengajar?: string | null;

  @IsOptional()
  @IsString()
  jadwal?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  kuota?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  harga?: number;

  @IsOptional()
  @IsString()
  level?: string | null;

  @IsOptional()
  @IsString()
  silabus?: string | null;
}

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const kursus = await this.prisma.kursus.findMany({
      orderBy: { id: 'asc' },
    });
    return kursus.map(withMateri);
  }

  async findOne(id: number) {
    const kursus = await this.prisma.kursus.findUnique({ where: { id } });
    if (!kursus) {
      throw new NotFoundException('Kursus not found');
    }
    return withMateri(kursus);
  }

  async create(data: CreateKursusDto) {
    return withMateri(await this.prisma.kursus.create({ data }));
  }

  async update(id: number, data: UpdateKursusDto) {
    await this.findOne(id);
    return withMateri(
      await this.prisma.kursus.update({ where: { id }, data }),
    );
  }

  async remove(id: number) {
    await this.findOne(id);
    return withMateri(await this.prisma.kursus.delete({ where: { id } }));
  }

  async reserve(id: number) {
    const result = await this.prisma.kursus.updateMany({
      where: { id, kuota: { gt: 0 } },
      data: { kuota: { decrement: 1 } },
    });
    if (result.count === 0) {
      await this.findOne(id);
      throw new ConflictException('Kursus is full');
    }
    return this.findOne(id);
  }

  async release(id: number) {
    return withMateri(
      await this.prisma.kursus.update({
        where: { id },
        data: { kuota: { increment: 1 } },
      }),
    );
  }
}
