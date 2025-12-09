// src/restaurants/restaurants.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { Restaurant, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../auth/auth-user.type';

type CreateRestaurantInput = {
  ownerId: number;
  name: string;
  description?: string | null;
  latitude: number;
  longitude: number;
  radiusMeters?: number;
  addressLine1?: string | null;
  city?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  isActive?: boolean;
};

type UpdateRestaurantInput = {
  name?: string;
  description?: string | null;
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
  addressLine1?: string | null;
  city?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  isActive?: boolean;
};

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Liste des restos visibles pour l'utilisateur connecté.
   * - ADMIN        → tous
   * - RESTAURATEUR → uniquement ses restos (ownerId = user.id)
   * - autres       → rien (pour le back-office)
   */
  async findAllForUser(user: AuthUser): Promise<Restaurant[]> {
    if (user.role === UserRole.ADMIN) {
      return this.prisma.restaurant.findMany({
        orderBy: { id: 'asc' },
      });
    }

    if (user.role === UserRole.RESTAURATEUR) {
      return this.prisma.restaurant.findMany({
        where: { ownerId: user.id },
        orderBy: { id: 'asc' },
      });
    }

    return [];
  }

  /**
   * Lecture d’un resto avec contrôle d’appartenance pour un RESTAURATEUR.
   */
  async findOneForUser(id: number, user: AuthUser): Promise<Restaurant> {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
    });

    if (!restaurant) {
      throw new NotFoundException(`Restaurant #${id} non trouvé`);
    }

    if (user.role === UserRole.RESTAURATEUR && restaurant.ownerId !== user.id) {
      // On renvoie 404 pour ne pas leak l’existence
      throw new NotFoundException(`Restaurant #${id} non trouvé`);
    }

    return restaurant;
  }

  // --- anciennes méthodes utilisées par d’autres endroits éventuels ---

  async findAll(): Promise<Restaurant[]> {
    return this.prisma.restaurant.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number): Promise<Restaurant> {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
    });

    if (!restaurant) {
      throw new NotFoundException(`Restaurant #${id} non trouvé`);
    }

    return restaurant;
  }

  async create(input: CreateRestaurantInput): Promise<Restaurant> {
    const {
      ownerId,
      name,
      description,
      latitude,
      longitude,
      radiusMeters,
      addressLine1,
      city,
      postalCode,
      countryCode,
      isActive,
    } = input;

    return this.prisma.restaurant.create({
      data: {
        ownerId,
        name,
        description: description ?? null,
        latitude,
        longitude,
        radiusMeters: radiusMeters ?? 500,
        addressLine1: addressLine1 ?? null,
        city: city ?? null,
        postalCode: postalCode ?? null,
        countryCode: countryCode ?? 'FR',
        isActive: isActive ?? true,
      },
    });
  }

  async update(id: number, input: UpdateRestaurantInput): Promise<Restaurant> {
    const {
      name,
      description,
      latitude,
      longitude,
      radiusMeters,
      addressLine1,
      city,
      postalCode,
      countryCode,
      isActive,
    } = input;

    return this.prisma.restaurant.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
        ...(radiusMeters !== undefined ? { radiusMeters } : {}),
        ...(addressLine1 !== undefined ? { addressLine1 } : {}),
        ...(city !== undefined ? { city } : {}),
        ...(postalCode !== undefined ? { postalCode } : {}),
        ...(countryCode !== undefined ? { countryCode } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });
  }
}
