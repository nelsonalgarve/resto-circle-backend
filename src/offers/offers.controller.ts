// src/offers/offers.controller.ts
import {
  Controller,
  Get,
  Query,
  Body,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Offer, OfferType, UserRole } from '@prisma/client';
import { OffersService } from './offers.service';
import { RestaurantsService } from '../restaurants/restaurants.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../auth/auth-user.type';

type CreateOfferBody = {
  restaurantId: number;
  type: OfferType;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  isActive?: boolean;
};

@UseGuards(JwtAuthGuard)
@Controller('offers')
export class OffersController {
  constructor(
    private readonly offersService: OffersService,
    private readonly restaurantsService: RestaurantsService,
  ) {}

  @Get()
  findAll(
    @Req() req: any,
    @Query('restaurantId') restaurantId?: string,
  ): Promise<Offer[]> {
    const user = req.user as AuthUser;
    const rid = restaurantId ? Number(restaurantId) : undefined;

    return this.offersService.findAllForUser(user, {
      restaurantId: rid && !Number.isNaN(rid) ? rid : undefined,
    });
  }

  @Post()
  async create(@Req() req: any, @Body() body: CreateOfferBody): Promise<Offer> {
    const user = req.user as AuthUser;
    const {
      restaurantId,
      type,
      title,
      description,
      startsAt,
      endsAt,
      isActive,
    } = body;

    const numericRestaurantId = Number(restaurantId);

    // Si RESTAURATEUR → on vérifie que le resto lui appartient
    if (user.role === UserRole.RESTAURATEUR) {
      await this.restaurantsService.findOneForUser(numericRestaurantId, user);
    }

    return this.offersService.create({
      restaurantId: numericRestaurantId,
      type,
      title,
      description,
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      isActive,
    });
  }
}
