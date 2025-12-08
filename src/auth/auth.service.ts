// src/auth/auth.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { UserRole, BillingPlanCode } from '@prisma/client';

import { AuthUser } from './auth-user.type';
import { JwtPayload } from './jwt-payload.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Vérifie email + mot de passe, renvoie un AuthUser ou null.
   */
  async validateUser(
    email: string,
    password: string,
  ): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        planCode: true,
        passwordHash: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return null;
    }

    // On met à jour lastLoginAt si tu l'as dans le modèle
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      planCode: user.planCode,
    };

    return authUser;
  }

  /**
   * Génère le JWT et renvoie { access_token, user }.
   */
  async login(user: AuthUser) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      planCode: user.planCode,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user,
    };
  }

  /**
   * Inscription d'un restaurateur :
   * - vérifie l'unicité de l'email
   * - hash le mot de passe
   * - crée un user RESTAURATEUR avec plan FREE
   * - renvoie { access_token, user } pour poser le cookie côté front
   */
  async register(
    email: string,
    password: string,
    name?: string,
  ): Promise<{ access_token: string; user: AuthUser }> {
    // 1) Vérifier si l'email existe déjà
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      throw new BadRequestException('Un compte existe déjà pour cet email.');
    }

    // 2) Hasher le mot de passe
    const hash = await bcrypt.hash(password, 10);

    // 3) Créer l'utilisateur
    const user = await this.prisma.user.create({
      data: {
        email,
        name: name ?? null,
        passwordHash: hash,
        role: UserRole.RESTAURATEUR,
        planCode: BillingPlanCode.FREE,
        isActive: true,
      },
    });

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      planCode: user.planCode,
    };

    // 4) Générer le token comme pour login
    const payload: JwtPayload = {
      sub: authUser.id,
      email: authUser.email,
      role: authUser.role,
      planCode: authUser.planCode,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user: authUser,
    };
  }
}
