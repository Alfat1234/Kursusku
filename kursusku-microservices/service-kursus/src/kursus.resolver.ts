import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { AppService } from './app.service.js';
import { KursusGraphql } from './kursus.graphql.js';

@Resolver(() => KursusGraphql)
export class KursusResolver {
  constructor(private readonly appService: AppService) {}

  @Query(() => [KursusGraphql], { name: 'kursus' })
  findAll() {
    return this.appService.findAll();
  }

  @Query(() => KursusGraphql, { name: 'kursusById' })
  findOne(@Args('id', { type: () => Int }) id: number) {
    return this.appService.findOne(id);
  }
}
