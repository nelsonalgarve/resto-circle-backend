// src/offers/offers.module.ts
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';
import { RestaurantsModule } from '../restaurants/restaurants.module';

@Module({
  imports: [
    PrismaModule,
    RestaurantsModule, // 👈 ici on amène RestaurantsService dans le contexte du module
  ],
  controllers: [OffersController],
  providers: [OffersService],
})
export class OffersModule {}
