// src/restaurants/restaurants.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Restaurant } from '@prisma/client';

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Liste tous les restaurants (admin)
   */
  async findAll(): Promise<Restaurant[]> {
    return this.prisma.restaurant.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Un restaurant par id
   */
  async findOne(id: number): Promise<Restaurant | null> {
    return this.prisma.restaurant.findUnique({
      where: { id },
    });
  }

  /**
   * Création d'un restaurant
   */
  async create(input: {
    ownerId: number;
    name: string;
    description?: string;
    latitude: number;
    longitude: number;
    radiusMeters?: number;
    addressLine1?: string;
    city?: string;
    postalCode?: string;
    countryCode?: string;
  }): Promise<Restaurant> {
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
        countryCode: countryCode ?? null,
        isActive: true,
      },
    });
  }

  /**
   * Mise à jour du statut (activer / désactiver)
   */
  async updateStatus(
    id: number,
    data: { isActive?: boolean },
  ): Promise<Restaurant> {
    return this.prisma.restaurant.update({
      where: { id },
      data,
    });
  }
}
