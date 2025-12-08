// src/restaurants/restaurants.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Patch,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { Restaurant, UserRole } from '@prisma/client';
import type { Request } from 'express';

import { RestaurantsService } from './restaurants.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { AuthUser } from '../auth/auth-user.type';

type CreateRestaurantBody = {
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
  // NOTE :
  // On ne passe PAS ownerId depuis le front pour l’instant :
  // - Restaurateur : ownerId = user.id (depuis le JWT)
  // - Admin : pour l’instant aussi, ou on ajoutera plus tard un champ spécifique
};

type UpdateRestaurantBody = Partial<CreateRestaurantBody>;

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  /**
   * Liste des restaurants :
   * - ADMIN : voit tous les restaurants
   * - RESTAURATEUR : ne voit que ses restaurants
   * - CUSTOMER : accès interdit
   */
  @Get()
  @Roles(UserRole.ADMIN, UserRole.RESTAURATEUR)
  async findAll(@Req() req: Request): Promise<Restaurant[]> {
    const user = req.user as AuthUser;

    if (user.role === UserRole.ADMIN) {
      // Vue globale
      return this.restaurantsService.findAll();
    }

    if (user.role === UserRole.RESTAURATEUR) {
      // Vue limitée à ses propres restaurants
      return this.restaurantsService.findByOwner(user.id);
    }

    // En théorie, on ne passe jamais ici à cause du @Roles,
    // mais on garde un check strict.
    throw new ForbiddenException('Accès réservé aux restaurateurs et admins.');
  }

  /**
   * Détail d’un restaurant :
   * - ADMIN : accès à tous
   * - RESTAURATEUR : uniquement ses restaurants
   */
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.RESTAURATEUR)
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ): Promise<Restaurant> {
    const user = req.user as AuthUser;
    const restaurant = await this.restaurantsService.findOne(id);

    if (user.role === UserRole.ADMIN) {
      return restaurant;
    }

    if (user.role === UserRole.RESTAURATEUR) {
      if (restaurant.ownerId !== user.id) {
        throw new ForbiddenException("Vous n'avez pas accès à ce restaurant.");
      }
      return restaurant;
    }

    throw new ForbiddenException('Accès refusé.');
  }

  /**
   * Création d’un restaurant :
   * - ADMIN : peut créer un restaurant (owner = lui pour l’instant,
   *           on pourra plus tard ajouter un champ pour choisir l’owner cible).
   * - RESTAURATEUR : crée un restaurant dont il est owner.
   */
  @Post()
  @Roles(UserRole.ADMIN, UserRole.RESTAURATEUR)
  async create(
    @Body() body: CreateRestaurantBody,
    @Req() req: Request,
  ): Promise<Restaurant> {
    const user = req.user as AuthUser;

    // Pour l’instant, on pose : owner = user connecté
    // (dans le futur : ADMIN pourra choisir l’owner via un champ explicite)
    const ownerId = user.id;

    return this.restaurantsService.create({
      ownerId,
      name: body.name,
      description: body.description ?? null,
      latitude: body.latitude,
      longitude: body.longitude,
      radiusMeters: body.radiusMeters ?? 500,
      addressLine1: body.addressLine1 ?? null,
      city: body.city ?? null,
      postalCode: body.postalCode ?? null,
      countryCode: body.countryCode ?? null,
      isActive: body.isActive ?? true,
    });
  }

  /**
   * Mise à jour d’un restaurant :
   * - ADMIN : peut modifier n’importe quel restaurant
   * - RESTAURATEUR : uniquement ses restaurants
   */
  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.RESTAURATEUR)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateRestaurantBody,
    @Req() req: Request,
  ): Promise<Restaurant> {
    const user = req.user as AuthUser;
    const restaurant = await this.restaurantsService.findOne(id);

    if (user.role !== UserRole.ADMIN && restaurant.ownerId !== user.id) {
      throw new ForbiddenException(
        "Vous n'avez pas le droit de modifier ce restaurant.",
      );
    }

    // On ne permet pas de changer l’owner via cette route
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
    } = body;

    return this.restaurantsService.update(id, {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(latitude !== undefined && { latitude }),
      ...(longitude !== undefined && { longitude }),
      ...(radiusMeters !== undefined && { radiusMeters }),
      ...(addressLine1 !== undefined && { addressLine1 }),
      ...(city !== undefined && { city }),
      ...(postalCode !== undefined && { postalCode }),
      ...(countryCode !== undefined && { countryCode }),
      ...(isActive !== undefined && { isActive }),
    });
  }
}
