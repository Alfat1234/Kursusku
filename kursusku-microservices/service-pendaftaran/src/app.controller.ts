import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
  Version,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthUser, JwtAuthGuard } from './auth.js';
import { CreatePendaftaranDto } from './create-pendaftaran.dto.js';
import { AppService } from './app.service.js';

type AuthenticatedRequest = Request & { user: AuthUser };

@Controller('pendaftaran')
@UseGuards(JwtAuthGuard)
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Version(['1', '2'])
  findAll(@Req() request: AuthenticatedRequest) {
    return this.appService.findAll(
      request.user.sub,
      request.user.role === 'ADMIN',
    );
  }

  @Get(':id')
  @Version(['1', '2'])
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const pendaftaran = await this.appService.findOne(id);
    if (
      request.user.role !== 'ADMIN' &&
      pendaftaran.pesertaId !== request.user.sub
    ) {
      throw new ForbiddenException('You may only access your own registrations');
    }
    return pendaftaran;
  }

  @Post()
  @Version(['1', '2'])
  create(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreatePendaftaranDto,
  ) {
    return this.appService.create(request.user.sub, body.kursusId);
  }

  @Patch(':id/cancel')
  @Version(['1', '2'])
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.appService.cancel(
      id,
      request.user.sub,
      request.user.role === 'ADMIN',
    );
  }
}
