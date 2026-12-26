import 'express-session';
import { UserRole } from '../areas/identity/models/user.entity';
import { ReviewChallenge } from '../areas/food-catalog/models/label-ocr.types';

declare module 'express-session' {
  interface SessionData {
    csrfToken?: string;
    labelOcrReview?: ReviewChallenge; // F24 random token only; no uploaded text.
    user?: {
      id: number;
      name: string;
      email: string;
      role: UserRole;
      isVerified?: boolean;
      createdAt?: Date;
      updatedAt?: Date;
    } | null;
  }
}

