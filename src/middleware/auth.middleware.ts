import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { AppError } from "../utils/appError";

type UserRole = "attendee" | "organizer";

export interface AuthenticatedUser {
  id: number;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const auth = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      let token = req.headers.authorization;

      if (token && token.startsWith("Bearer ")) {
        token = token.slice(7);
      }

      if (!token) {
        next(new AppError("Unauthorized access", 401));
        return;
      }

      const decoded = jwt.verify(token as string, config.jwt_secret) as JwtPayload;

      if (decoded.role !== "attendee" && decoded.role !== "organizer")
      {
        next(new AppError("Unauthorized access", 401));
        return;
      }

      const user: AuthenticatedUser = {
        id: decoded.id,
        role: decoded.role,
      };

      
      if (roles.length > 0 && !roles.includes(user.role)) {
        next(new AppError("Forbidden", 403));
        return;
      }

      req.user = user;
      next();
    } catch {
      next(new AppError("Unauthorized access", 401));
    }
  };
};

export default auth;
