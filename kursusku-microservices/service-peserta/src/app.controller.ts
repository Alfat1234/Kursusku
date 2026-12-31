import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Req,
  UseGuards,
  Version,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthUser, JwtAuthGuard } from './auth.js';
import { AppService } from './app.service.js';

type AuthenticatedRequest = Request & { user: AuthUser };

@Controller('peserta')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('me')
  @Version(['1', '2'])
  @UseGuards(JwtAuthGuard)
  getMe(@Req() request: AuthenticatedRequest) {
    return this.appService.findParticipant(request.user.sub);
  }

  @Get(':id')
  @Version(['1', '2'])
  @UseGuards(JwtAuthGuard)
  getParticipant(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    if (request.user.role !== 'ADMIN' && request.user.sub !== id) {
      throw new ForbiddenException('You may only access your own profile');
    }
    return this.appService.findParticipant(id);
  }
}
