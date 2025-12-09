// src/offers/offers.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Offer, OfferType, UserRole } from '@prisma/client';
import { AuthUser } from '../auth/auth-user.type';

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

type FindAllParams = {
  restaurantId?: number;
};

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Liste des offres visibles pour un utilisateur.
   * - ADMIN        → toutes les offres actives (et dans la fenêtre de dates)
   * - RESTAURATEUR → uniquement les offres de SES restaurants
   */
  async findAllForUser(
    user: AuthUser,
    params?: FindAllParams,
  ): Promise<Offer[]> {
    const now = new Date();
    const restaurantId = params?.restaurantId;

    const where: any = {
      ...(restaurantId ? { restaurantId } : {}),
      isActive: true,
      startsAt: { lte: now },
      endsAt: { gte: now },
      restaurant: {
        isActive: true,
        ...(user.role === UserRole.RESTAURATEUR ? { ownerId: user.id } : {}),
      },
    };

    return this.prisma.offer.findMany({
      where,
      orderBy: { startsAt: 'asc' },
    });
  }

  // ancien findAll (non scoppé) si tu en as besoin ailleurs
  async findAll(params?: FindAllParams): Promise<Offer[]> {
    const now = new Date();
    const restaurantId = params?.restaurantId;

    return this.prisma.offer.findMany({
      where: {
        ...(restaurantId ? { restaurantId } : {}),
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
        restaurant: { isActive: true },
      },
      orderBy: { startsAt: 'asc' },
    });
  }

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

// Formule Haversine
function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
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
