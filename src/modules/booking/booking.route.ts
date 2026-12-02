import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";

const router = Router();

router.get("/", auth(), bookingController.getUserBookings);
router.post("/", auth(), bookingController.createBooking);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoute = router;
