import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service";

const signupUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await authService.createUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const authController = {
  signupUser,
};
