// src/restaurants/restaurants.module.ts
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RestaurantsService } from './restaurants.service';
import { RestaurantsController } from './restaurants.controller';

@Module({
  imports: [PrismaModule],
  controllers: [RestaurantsController],
  providers: [RestaurantsService],
  // 🔴 IMPORTANT : on exporte le service pour qu'il soit visible dans d'autres modules
  exports: [RestaurantsService],
})
export class RestaurantsModule {}
