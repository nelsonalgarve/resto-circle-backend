// src/offers/offers.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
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

type UpdateOfferInput = {
  type?: OfferType;
  title?: string;
  description?: string;
  startsAt?: Date;
  endsAt?: Date;
  isActive?: boolean;
};

type FindAllParams = {
  restaurantId?: number;
  onlyActive?: boolean;
};

@Injectable()
export class OffersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Liste des offres pour l'admin / restaurateur.
   *
   * - restaurantId : filtre sur un restaurant précis
   * - onlyActive   : si true, ne renvoie que les offres actives & en cours
   */
  async findAll(params?: FindAllParams): Promise<Offer[]> {
    const now = new Date();
    const restaurantId = params?.restaurantId;
    const onlyActive = params?.onlyActive ?? false;

    return this.prisma.offer.findMany({
      where: {
        ...(restaurantId ? { restaurantId } : {}),
        ...(onlyActive
          ? {
              isActive: true,
              startsAt: { lte: now },
              endsAt: { gte: now },
              restaurant: { isActive: true },
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Toutes les offres des restaurants appartenant à un owner donné.
   * Utilisé pour la vue "restaurateur" sans filtre restaurantId.
   */
  async findAllForOwner(ownerId: number): Promise<Offer[]> {
    return this.prisma.offer.findMany({
      where: {
        restaurant: {
          ownerId,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Détail d'une offre par id.
   */
  async findOne(id: number): Promise<Offer> {
    const offer = await this.prisma.offer.findUnique({
      where: { id },
    });

    if (!offer) {
      throw new NotFoundException(`Offre #${id} non trouvée`);
    }

    return offer;
  }

  /**
   * Création d'une offre (admin / restaurateur).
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
   * Mise à jour d'une offre (titre, description, période, isActive...).
   * Le changement de restaurantId n'est pas géré ici.
   */
  async update(id: number, input: UpdateOfferInput): Promise<Offer> {
    // Vérifie l'existence (et renvoie un 404 propre si nécessaire)
    await this.findOne(id);

    const { type, title, description, startsAt, endsAt, isActive } = input;

    return this.prisma.offer.update({
      where: { id },
      data: {
        ...(type !== undefined ? { type } : {}),
        ...(title !== undefined ? { title } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(startsAt !== undefined ? { startsAt } : {}),
        ...(endsAt !== undefined ? { endsAt } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });
  }

  /**
   * Recherche des offres proches (pour l'app mobile).
   * Filtre uniquement les offres actives & en cours, et restaurants actifs.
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
