import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { JwtModule } from '@nestjs/jwt';
import { ValidationPipe } from '@nestjs/common';
import { AppController, InternalKeyGuard } from './app.controller.js';
import { AppService } from './app.service.js';
import { JwtAuthGuard, RolesGuard } from './auth.js';
import { KursusResolver } from './kursus.resolver.js';
import { PrismaService } from './prisma.service.js';

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is required');
  return secret;
}

@Module({
  imports: [
    JwtModule.register({ secret: jwtSecret() }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    KursusResolver,
    PrismaService,
    JwtAuthGuard,
    RolesGuard,
    InternalKeyGuard,
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true }) },
  ],
})
export class AppModule {}
