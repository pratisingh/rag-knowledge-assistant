import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QueryDto } from './query.dto';
import { RagService } from './rag.service';

@Controller('rag')
@UseGuards(JwtAuthGuard)
export class RagController {
  constructor(private readonly rag: RagService) {}

  @Post('query')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  query(@CurrentUser() user: AuthUser, @Body() body: QueryDto) {
    return this.rag.answer(user.id, body.question);
  }
}
