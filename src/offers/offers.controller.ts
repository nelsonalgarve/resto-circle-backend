// src/offers/offers.controller.ts
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseFloatPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { OffersService } from './offers.service';
import { OfferType } from '@prisma/client';

@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  /**
   * ADMIN – toutes les offres (dashboard)
   * GET /offers
   */
  @Get()
  findAll() {
    return this.offersService.findAll();
  }

  /**
   * ADMIN – offres d'un restaurant
   * GET /offers/restaurant/:restaurantId
   */
  @Get('restaurant/:restaurantId')
  findByRestaurant(@Param('restaurantId', ParseIntPipe) restaurantId: number) {
    return this.offersService.findByRestaurant(restaurantId);
  }

  /**
   * PUBLIC / MOBILE – offres à proximité
   * GET /offers/nearby?lat=..&lng=..&radiusMeters=..
   */
  @Get('nearby')
  findNearby(
    @Query('lat', ParseFloatPipe) lat: number,
    @Query('lng', ParseFloatPipe) lng: number,
    @Query('radiusMeters') radiusMeters?: string,
  ) {
    const radius = radiusMeters ? Number(radiusMeters) : undefined;
    return this.offersService.findNearby({
      latitude: lat,
      longitude: lng,
      radiusMeters: radius,
    });
  }

  /**
   * ADMIN – création d'une offre
   * POST /offers
   */
  @Post()
  create(
    @Body()
    body: {
      restaurantId: number;
      type: OfferType;
      title: string;
      description: string;
      startsAt: string;
      endsAt: string;
      isActive?: boolean;
    },
  ) {
    return this.offersService.create({
      restaurantId: body.restaurantId,
      type: body.type,
      title: body.title,
      description: body.description,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
      isActive: body.isActive,
    });
  }

  /**
   * ADMIN – mise à jour du statut (activer / désactiver)
   * PATCH /offers/:id
   */
  @Patch(':id')
  updateStatus(@Param('id') id: string, @Body() body: { isActive?: boolean }) {
    const numericId = Number(id);
    if (Number.isNaN(numericId)) {
      throw new BadRequestException('Invalid offer id');
    }

    return this.offersService.updateStatus(numericId, body);
  }
}
