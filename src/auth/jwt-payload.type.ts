// src/auth/jwt-payload.type.ts
import { UserRole, BillingPlanCode } from '@prisma/client';

export type JwtPayload = {
  sub: number;
  email: string;
  role: UserRole;
  planCode: BillingPlanCode;
  iat?: number;
  exp?: number;
};
