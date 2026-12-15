import { createHash, timingSafeEqual } from 'node:crypto';
import {
  Body,
  Controller,
  HttpCode,
  NotFoundException,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { LoginDto } from './login.dto';

const safeEqual = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

/**
 * DEMO AUTHENTICATION ONLY.
 * A single credential pair from DEMO_USER_EMAIL / DEMO_USER_PASSWORD is accepted. The endpoint is
 * disabled unless both variables are set. Replace with PostgreSQL users and bcrypt hashes before
 * production; downstream code only depends on the JWT `sub`/`email` claims.
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  login(@Body() body: LoginDto) {
    const demoEmail = this.config.get<string>('DEMO_USER_EMAIL');
    const demoPassword = this.config.get<string>('DEMO_USER_PASSWORD');
    if (!demoEmail || !demoPassword) throw new NotFoundException('Demo authentication is disabled');

    const valid =
      safeEqual(body.email.toLowerCase(), demoEmail.toLowerCase()) &&
      safeEqual(body.password, demoPassword);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const accessToken = this.jwtService.sign({ sub: demoEmail.toLowerCase(), email: demoEmail });
    return { accessToken, user: { email: demoEmail } };
  }
}
