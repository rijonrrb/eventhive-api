import { pool } from "../../config/db";
import { AppError, type AppErrorDetail } from "../../utils/appError";
import type { AuthenticatedUser } from "../../middleware/auth.middleware";
import type { ICreateBookingPayload } from "./booking.interface";

const createBooking = async (payload: ICreateBookingPayload, user: AuthenticatedUser) => {
    let { event_id, tickets_booked } = payload || {};

    const errors: AppErrorDetail[] = [];

    event_id = typeof event_id === "number" ? event_id : 0;
    tickets_booked = typeof tickets_booked === "number" ? tickets_booked : 0;

    if (!Number.isInteger(event_id) || event_id < 1) {
        errors.push({ field: "event_id", message: "Must be a valid event ID" });
    }

    if (!Number.isInteger(tickets_booked) || tickets_booked < 1) {
        errors.push({
        field: "tickets_booked",
        message: "Must be a positive integer",
        });
    }

    if (errors.length > 0) {
        throw new AppError("Validation Error", 400, errors);
    }

    const eventResult = await pool.query(
        "SELECT id, organizer_id, date, available_seats, price FROM events WHERE id = $1",
        [event_id],
    );

    if (eventResult.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }

    const event = eventResult.rows[0];
    if (Number(event.organizer_id) === user.id) {
        throw new AppError("Organizers cannot book their own events", 403);
    }
    if (new Date(event.date).getTime() <= Date.now()) {
        throw new AppError("Cannot book tickets for an event that has passed", 400);
    }
    if (Number(event.available_seats) < tickets_booked) {
        throw new AppError("Insufficient available seats for this event", 400);
    }

    const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);
    const seatResult = await pool.query(
        "UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2 AND available_seats >= $1 RETURNING id",
        [tickets_booked, event_id],
    );

    if (seatResult.rows.length === 0) {
        throw new AppError("Insufficient available seats for this event", 400);
    }

    const bookingResult = await pool.query(`
        INSERT INTO bookings (
        event_id, attendee_id, tickets_booked, total_price, status)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                status, created_at, updated_at`,
        [event_id, user.id, tickets_booked, totalPrice, "confirmed"],
    );

    return bookingResult.rows[0];
};

const getUserBookings = async (userId: number) => {
    const result = await pool.query(`
        SELECT b.id, b.event_id, e.title, e.date, e.location,
            b.tickets_booked, b.total_price, b.status, b.created_at
        FROM bookings b JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1 ORDER BY b.created_at DESC`,
        [userId],
    );

    const bookings = result.rows.map((booking) => {
        return {
        id: booking.id,
        event: {
            id: booking.event_id,
            title: booking.title,
            date: booking.date,
            location: booking.location,
        },
        tickets_booked: booking.tickets_booked,
        total_price: booking.total_price,
        status: booking.status,
        created_at: booking.created_at,
        };
    });

    return bookings;
};

const cancelBooking = async (id: string, user: AuthenticatedUser) => {
    const bookingId = Number(id);

    if (!Number.isInteger(bookingId) || bookingId < 1) {
        throw new AppError("Validation Error", 400, [
        { field: "id", message: "Must be a positive integer" },
        ]);
    }

    const bookingResult = await pool.query(
        "SELECT id, event_id, attendee_id, tickets_booked, total_price, status, created_at FROM bookings WHERE id = $1",
        [bookingId],
    );

    if (bookingResult.rows.length === 0) {
        throw new AppError("Booking not found", 404);
    }

    const booking = bookingResult.rows[0];

    if (booking.attendee_id !== user.id) {
        throw new AppError("Forbidden", 403);
    }

    if (booking.status === "cancelled") {
        throw new AppError("Booking is already cancelled", 409);
    }

    const eventResult = await pool.query(
        "SELECT date FROM events WHERE id = $1",
        [booking.event_id],
    );

    if (new Date(eventResult.rows[0].date).getTime() <= Date.now()) {
        throw new AppError("Cannot cancel a booking after the event has started", 400);
    }

    const cancelledResult = await pool.query(`
        UPDATE bookings SET status = $2, updated_at = NOW() WHERE id = $1
        RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
        [bookingId, "cancelled"],
    );

    await pool.query(`
        UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2`,
        [booking.tickets_booked, booking.event_id],
    );

    return cancelledResult.rows[0];
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking
};
