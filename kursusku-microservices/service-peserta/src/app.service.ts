import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class AppService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(data: RegisterDto) {
    const passwordHash = await bcrypt.hash(data.password, 12);
    try {
      const peserta = await this.prisma.peserta.create({
        data: {
          nama: data.nama,
          email: data.email.toLowerCase(),
          passwordHash,
          noHp: data.noHp,
          jenjangPendidikan: data.jenjangPendidikan,
          alamat: data.alamat,
        },
        select: { id: true, nama: true, email: true, role: true },
      });
      return { peserta, accessToken: await this.issueToken(peserta) };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async login(data: LoginDto) {
    const peserta = await this.prisma.peserta.findUnique({
      where: { email: data.email.toLowerCase() },
    });
    if (!peserta || !(await bcrypt.compare(data.password, peserta.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { passwordHash: _, ...profile } = peserta;
    return {
      peserta: profile,
      accessToken: await this.issueToken(profile),
    };
  }

  async findParticipant(id: number) {
    const peserta = await this.prisma.peserta.findUnique({
      where: { id },
      select: {
        id: true,
        nama: true,
        email: true,
        noHp: true,
        jenjangPendidikan: true,
        alamat: true,
        role: true,
        createdAt: true,
      },
    });
    if (!peserta) throw new NotFoundException('Peserta not found');
    return peserta;
  }

  private issueToken(peserta: { id: number; email: string; role: Role }) {
    return this.jwtService.signAsync({
      sub: peserta.id,
      email: peserta.email,
      role: peserta.role,
    });
  }
}
