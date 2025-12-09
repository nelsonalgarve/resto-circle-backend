// src/restaurants/restaurants.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Restaurant } from '@prisma/client';
import { RestaurantsService } from './restaurants.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../auth/auth-user.type';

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
};

type UpdateRestaurantBody = Partial<CreateRestaurantBody>;

@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Get()
  findAll(@Req() req: any): Promise<Restaurant[]> {
    const user = req.user as AuthUser;
    return this.restaurantsService.findAllForUser(user);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ): Promise<Restaurant> {
    const user = req.user as AuthUser;
    return this.restaurantsService.findOneForUser(id, user);
  }

  @Post()
  create(
    @Req() req: any,
    @Body() body: CreateRestaurantBody,
  ): Promise<Restaurant> {
    const user = req.user as AuthUser;

    // Pour l’instant : un restaurateur ne crée que ses propres restos
    const ownerId = user.id;

    return this.restaurantsService.create({
      ownerId,
      ...body,
    });
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateRestaurantBody,
    @Req() req: any,
  ): Promise<Restaurant> {
    const user = req.user as AuthUser;

    // sécurité : vérifie qu’il a bien accès
    await this.restaurantsService.findOneForUser(id, user);

    return this.restaurantsService.update(id, body);
  }
}
