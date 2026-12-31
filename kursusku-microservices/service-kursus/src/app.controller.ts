import {
  Body,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Injectable,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
  Version,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard, Roles, RolesGuard } from './auth.js';
import { AppService, CreateKursusDto, UpdateKursusDto } from './app.service.js';

@Injectable()
export class InternalKeyGuard {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.SERVICE_API_KEY;
    if (!expected) {
      throw new Error('SERVICE_API_KEY is required for internal endpoints');
    }
    const supplied = context
      .switchToHttp()
      .getRequest<Request>()
      .get('x-service-key');
    return supplied === expected;
  }
}

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return 'Kursus service is running';
  }

  @Get('kursus')
  @Version(['1', '2'])
  findAll() {
    return this.appService.findAll();
  }

  @Get('kursus/:id')
  @Version(['1', '2'])
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.appService.findOne(id);
  }

  @Post('kursus')
  @Version(['1', '2'])
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  create(@Body() body: CreateKursusDto) {
    return this.appService.create(body);
  }

  @Patch('kursus/:id')
  @Version(['1', '2'])
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateKursusDto,
  ) {
    return this.appService.update(id, body);
  }

  @Delete('kursus/:id')
  @Version(['1', '2'])
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.appService.remove(id);
  }

  @Post('internal/kursus/:id/reserve')
  @UseGuards(InternalKeyGuard)
  reserve(@Param('id', ParseIntPipe) id: number) {
    return this.appService.reserve(id);
  }

  @Post('internal/kursus/:id/release')
  @UseGuards(InternalKeyGuard)
  release(@Param('id', ParseIntPipe) id: number) {
    return this.appService.release(id);
  }
}
