// src/offers/offers.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Offer, OfferType } from '@prisma/client';

type NearbyOffer = Offer & {
  restaurant: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
  };
  distanceMeters: number;
};

type CreateOfferInput = {
  restaurantId: number;
  type: OfferType;
  title: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  isActive?: boolean;
};

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * ADMIN – liste toutes les offres, avec nom du restaurant
   */
  async findAll(): Promise<
    (Offer & {
      restaurant: { id: number; name: string };
    })[]
  > {
    return this.prisma.offer.findMany({
      orderBy: { startsAt: 'desc' },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  /**
   * ADMIN – offres d'un restaurant
   */
  async findByRestaurant(restaurantId: number): Promise<Offer[]> {
    return this.prisma.offer.findMany({
      where: { restaurantId },
      orderBy: { startsAt: 'desc' },
    });
  }

  /**
   * Création d'une offre
   */
  async create(input: CreateOfferInput): Promise<Offer> {
    const {
      restaurantId,
      type,
      title,
      description,
      startsAt,
      endsAt,
      isActive,
    } = input;

    return this.prisma.offer.create({
      data: {
        restaurantId,
        type,
        title,
        description,
        startsAt,
        endsAt,
        isActive: isActive ?? true,
      },
    });
  }

  /**
   * Mise à jour simple du statut (isActive).
   */
  async updateStatus(id: number, data: { isActive?: boolean }): Promise<Offer> {
    return this.prisma.offer.update({
      where: { id },
      data,
    });
  }

  /**
   * PUBLIC / MOBILE – offres actives à proximité.
   */
  async findNearby(params: {
    latitude: number;
    longitude: number;
    radiusMeters?: number;
  }): Promise<NearbyOffer[]> {
    const { latitude, longitude, radiusMeters } = params;
    const now = new Date();

    const offers = await this.prisma.offer.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
        restaurant: { isActive: true },
      },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            latitude: true,
            longitude: true,
            radiusMeters: true,
          },
        },
      },
    });

    const results: NearbyOffer[] = [];

    for (const offer of offers) {
      const dist = haversineDistanceMeters(
        latitude,
        longitude,
        offer.restaurant.latitude,
        offer.restaurant.longitude,
      );

      const effectiveRadius = radiusMeters ?? offer.restaurant.radiusMeters;

      if (dist <= effectiveRadius) {
        results.push({
          ...offer,
          distanceMeters: dist,
        });
      }
    }

    results.sort((a, b) => a.distanceMeters - b.distanceMeters);

    return results;
  }
}

// Formule Haversine simple en mètres
function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000; // rayon de la Terre en mètres
  const toRad = (v: number) => (v * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
