import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Controller('auth')
export class AuthController {
  constructor(private readonly jwtService: JwtService) {}

  @Post('login')
  login(@Body() body: { email?: string; password?: string }) {
    if (!body.email || !body.password) throw new UnauthorizedException('Email and password required');
    // MVP only: replace with PostgreSQL users and bcrypt password verification.
    const token = this.jwtService.sign({ sub: body.email, email: body.email });
    return { accessToken: token, user: { email: body.email } };
  }
}
