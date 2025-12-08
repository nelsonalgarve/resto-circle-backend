// src/restaurants/restaurants.controller.ts
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { RestaurantsService } from './restaurants.service';
import { Restaurant } from '@prisma/client';

@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  /**
   * GET /restaurants
   */
  @Get()
  findAll(): Promise<Restaurant[]> {
    return this.restaurantsService.findAll();
  }

  /**
   * GET /restaurants/:id
   */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Restaurant | null> {
    return this.restaurantsService.findOne(id);
  }

  /**
   * POST /restaurants
   * (simple création pour l'admin / tests)
   */
  @Post()
  create(
    @Body()
    body: {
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
    },
  ): Promise<Restaurant> {
    return this.restaurantsService.create({
      ownerId: body.ownerId,
      name: body.name,
      description: body.description,
      latitude: body.latitude,
      longitude: body.longitude,
      radiusMeters: body.radiusMeters,
      addressLine1: body.addressLine1,
      city: body.city,
      postalCode: body.postalCode,
      countryCode: body.countryCode,
    });
  }

  /**
   * PATCH /restaurants/:id
   * Activer / désactiver le restaurant
   */
  @Patch(':id')
  updateStatus(
    @Param('id') id: string,
    @Body() body: { isActive?: boolean },
  ): Promise<Restaurant> {
    const numericId = Number(id);
    if (Number.isNaN(numericId)) {
      throw new BadRequestException('Invalid restaurant id');
    }

    return this.restaurantsService.updateStatus(numericId, body);
  }
}
