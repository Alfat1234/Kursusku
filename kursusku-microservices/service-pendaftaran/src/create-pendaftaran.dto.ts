import { IsInt, Min } from 'class-validator';

export class CreatePendaftaranDto {
  @IsInt()
  @Min(1)
  kursusId!: number;
}
