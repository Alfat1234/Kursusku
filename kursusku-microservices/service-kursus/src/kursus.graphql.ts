import {
  Field,
  GraphQLISODateTime,
  Int,
  ObjectType,
} from '@nestjs/graphql';

@ObjectType()
export class KursusGraphql {
  @Field(() => Int)
  id!: number;

  @Field()
  kode!: string;

  @Field()
  judul!: string;

  @Field(() => String, { nullable: true })
  deskripsi!: string | null;

  @Field(() => String, { nullable: true })
  pengajar!: string | null;

  @Field(() => String, { nullable: true })
  jadwal!: string | null;

  @Field(() => Int)
  kuota!: number;

  @Field(() => Int)
  harga!: number;

  @Field(() => String, { nullable: true })
  level!: string | null;

  @Field(() => String, { nullable: true })
  silabus!: string | null;

  @Field(() => String, { nullable: true })
  materi!: string | null;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;

  @Field(() => GraphQLISODateTime)
  updatedAt!: Date;
}
