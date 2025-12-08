// src/auth/auth.controller.ts
import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthUser } from './auth-user.type';

type LoginBody = {
  email: string;
  password: string;
};

type RegisterBody = {
  name?: string | null;
  email: string;
  password: string;
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() body: LoginBody) {
    const { email, password } = body;

    const user: AuthUser | null = await this.authService.validateUser(
      email,
      password,
    );

    if (!user) {
      throw new UnauthorizedException('Email ou mot de passe invalide');
    }

    return this.authService.login(user);
  }

  @Post('register')
  async register(@Body() body: RegisterBody) {
    const { name, email, password } = body;

    // AuthService.register renvoie { access_token, user }
    return this.authService.register(email, password, name ?? undefined);
  }
}
