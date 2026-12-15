import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class QueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  question!: string;
}
