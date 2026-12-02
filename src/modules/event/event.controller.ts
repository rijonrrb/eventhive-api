import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/appError";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new AppError("Unauthorized access", 401);
    }

    const event = await eventService.createEvent(req.body, req.user.id);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

const getAllEvents = async (req: Request, res: Response,next: NextFunction) => {
  try {
    const search = req.query.search;
    
    if (search && typeof search !== "string") {
    throw new AppError("Validation Error", 400, [
        { field: "search", message: "Must be a string" },
    ]);
    }

    const events = await eventService.getAllEvents(search);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleEvent = async (req: Request, res: Response,next: NextFunction) => {
  try {
    const { id } = req.params;
    const event = await eventService.getSingleEvent(id as string);
    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new AppError("Unauthorized access", 401);
    }

    const { id } = req.params;
    const event = await eventService.updateEvent(
      id as string,
      req.body,
      req.user,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req: Request,res: Response, next: NextFunction,) => {
  try {
    if (!req.user) {
      throw new AppError("Unauthorized access", 401);
    }

    const { id } = req.params;
    await eventService.deleteEvent(
      id as string,
      req.user,
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

export const eventController = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};
