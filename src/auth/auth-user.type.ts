// src/auth/auth-user.type.ts
import { UserRole, BillingPlanCode } from '@prisma/client';

export type AuthUser = {
  id: number;
  email: string;
  name?: string | null; // 👈 optionnel pour le JWT
  role: UserRole;
  planCode: BillingPlanCode;
};
