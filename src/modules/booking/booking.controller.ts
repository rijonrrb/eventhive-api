import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/appError";
import { bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new AppError("Unauthorized access", 401);
    }

    const booking = await bookingService.createBooking(req.body, req.user);
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
};
