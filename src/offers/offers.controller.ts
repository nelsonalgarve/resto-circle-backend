// src/offers/offers.controller.ts
import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { Offer, OfferType, UserRole } from '@prisma/client';
import type { Request } from 'express';

import { OffersService } from './offers.service';
import { RestaurantsService } from '../restaurants/restaurants.service';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { AuthUser } from '../auth/auth-user.type';

type CreateOfferBody = {
  restaurantId: number;
  type: OfferType;
  title: string;
  description: string;
  startsAt: string; // ISO côté front
  endsAt: string; // ISO côté front
  isActive?: boolean;
};

// On ne permet pas de changer restaurantId via update
type UpdateOfferBody = Partial<{
  type: OfferType;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}>;

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('offers')
export class OffersController {
  constructor(
    private readonly offersService: OffersService,
    private readonly restaurantsService: RestaurantsService,
  ) {}

  /**
   * GET /offers?restaurantId=...
   *
   * - ADMIN : peut tout voir (avec ou sans filtre restaurantId)
   * - RESTAURATEUR :
   *    - si restaurantId fourni → on vérifie que ce resto lui appartient
   *    - sinon → toutes les offres de ses restaurants
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.RESTAURATEUR)
  async findAll(
    @Req() req: Request,
    @Query('restaurantId') restaurantId?: string,
  ): Promise<Offer[]> {
    const user = req.user as AuthUser;
    const rid = restaurantId ? Number(restaurantId) : undefined;
    const parsedRestaurantId = rid && !Number.isNaN(rid) ? rid : undefined;

    if (user.role === UserRole.ADMIN) {
      // Vue globale admin
      return this.offersService.findAll({
        restaurantId: parsedRestaurantId,
      });
    }

    // RESTAURATEUR
    if (parsedRestaurantId) {
      // On vérifie que le resto lui appartient
      const restaurant =
        await this.restaurantsService.findOne(parsedRestaurantId);
      if (restaurant.ownerId !== user.id) {
        throw new ForbiddenException(
          "Vous n'avez pas accès aux offres de ce restaurant.",
        );
      }

      return this.offersService.findAll({
        restaurantId: parsedRestaurantId,
      });
    }

    // Pas de restaurantId → toutes les offres de SES restaurants
    return this.offersService.findAllForOwner(user.id);
  }

  /**
   * POST /offers
   *
   * Création d'une offre :
   * - ADMIN : peut créer pour n'importe quel restaurant
   * - RESTAURATEUR : seulement pour ses restaurants
   */
  @Post()
  @Roles(UserRole.ADMIN, UserRole.RESTAURATEUR)
  async create(
    @Req() req: Request,
    @Body() body: CreateOfferBody,
  ): Promise<Offer> {
    const user = req.user as AuthUser;

    const restaurantId = Number(body.restaurantId);
    if (Number.isNaN(restaurantId)) {
      throw new BadRequestException('restaurantId invalide');
    }

    // On vérifie l'appartenance du resto si RESTAURATEUR
    const restaurant = await this.restaurantsService.findOne(restaurantId);
    if (user.role !== UserRole.ADMIN && restaurant.ownerId !== user.id) {
      throw new ForbiddenException(
        "Vous ne pouvez pas créer d'offre pour ce restaurant.",
      );
    }

    const { type, title, description, startsAt, endsAt, isActive } = body;

    const startsAtDate = new Date(startsAt);
    const endsAtDate = new Date(endsAt);
    if (
      Number.isNaN(startsAtDate.getTime()) ||
      Number.isNaN(endsAtDate.getTime())
    ) {
      throw new BadRequestException('Dates invalides pour startsAt/endsAt');
    }

    return this.offersService.create({
      restaurantId,
      type,
      title,
      description,
      startsAt: startsAtDate,
      endsAt: endsAtDate,
      isActive,
    });
  }

  /**
   * PATCH /offers/:id
   *
   * Mise à jour d'une offre (titre, description, période, isActive…).
   * Utilisé notamment par ton toggle "Activer/Désactiver".
   *
   * - ADMIN : peut modifier toutes les offres
   * - RESTAURATEUR : seulement les offres de ses restaurants
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.RESTAURATEUR)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
    @Body() body: UpdateOfferBody,
  ): Promise<Offer> {
    const user = req.user as AuthUser;

    // On récupère l'offre pour vérifier le restaurant / owner
    const offer = await this.offersService.findOne(id);
    const restaurant = await this.restaurantsService.findOne(
      offer.restaurantId,
    );

    if (user.role !== UserRole.ADMIN && restaurant.ownerId !== user.id) {
      throw new ForbiddenException('Vous ne pouvez pas modifier cette offre.');
    }

    const data: any = {};

    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.type !== undefined) data.type = body.type;
    if (body.isActive !== undefined) data.isActive = body.isActive;

    if (body.startsAt !== undefined) {
      const d = new Date(body.startsAt);
      if (Number.isNaN(d.getTime())) {
        throw new BadRequestException('startAt invalide');
      }
      data.startsAt = d;
    }

    if (body.endsAt !== undefined) {
      const d = new Date(body.endsAt);
      if (Number.isNaN(d.getTime())) {
        throw new BadRequestException('endsAt invalide');
      }
      data.endsAt = d;
    }

    return this.offersService.update(id, data);
  }
}
