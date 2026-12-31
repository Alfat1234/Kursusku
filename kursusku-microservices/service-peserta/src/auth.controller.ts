import { Body, Controller, Post, Version } from '@nestjs/common';
import { AppService } from './app.service.js';
import { LoginDto, RegisterDto } from './auth.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly appService: AppService) {}

  @Post('register')
  @Version(['1', '2'])
  register(@Body() body: RegisterDto) {
    return this.appService.register(body);
  }

  @Post('login')
  @Version(['1', '2'])
  login(@Body() body: LoginDto) {
    return this.appService.login(body);
  }
}
