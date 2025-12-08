// src/restaurants/restaurants.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Restaurant } from '@prisma/client';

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
  // on ne gère pas le changement de owner ici pour l’instant
};

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Liste de tous les restaurants (vue ADMIN).
   */
  async findAll(): Promise<Restaurant[]> {
    return this.prisma.restaurant.findMany({
      orderBy: { id: 'asc' },
    });
  }

  /**
   * Liste des restaurants pour un owner donné (vue RESTAURATEUR).
   */
  async findByOwner(ownerId: number): Promise<Restaurant[]> {
    return this.prisma.restaurant.findMany({
      where: { ownerId },
      orderBy: { id: 'asc' },
    });
  }

  /**
   * Détail d'un restaurant.
   */
  async findOne(id: number): Promise<Restaurant> {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
    });

    if (!restaurant) {
      throw new NotFoundException(`Restaurant #${id} non trouvé`);
    }

    return restaurant;
  }

  /**
   * Création d'un restaurant.
   * L'ownerId vient du user connecté (ADMIN ou RESTAURATEUR).
   */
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

  /**
   * Mise à jour d'un restaurant (sans changer l'owner).
   */
  async update(id: number, input: UpdateRestaurantInput): Promise<Restaurant> {
    // on vérifie qu'il existe déjà
    await this.findOne(id);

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
