import { pool } from "../../config/db";
import type { AuthenticatedUser } from "../../middleware/auth.middleware";
import { AppError, type AppErrorDetail } from "../../utils/appError";
import type { ICreateEventPayload, IUpdateEventPayload } from "./event.interface";


const createEvent = async (payload: ICreateEventPayload, organizerId: number) => {

    let { title, description, category, date, location, total_seats, price } = payload; 

    const errors: AppErrorDetail[] = [];

    title = typeof title === "string" ? title.trim() : "";
    description = typeof description === "string" ? description.trim() : "";
    category = typeof category === "string" ? category.trim() : "";
    date = typeof date === "string" ? date : "";
    location = typeof location === "string" ? location.trim() : "";
    total_seats = typeof total_seats === "number" ? total_seats : 0;
    price = typeof price === "number" ? price : 0;

    if (!title) {
        errors.push({ field: "title", message: "Title is required" });
    }
    if (!description) {
        errors.push({ field: "description", message: "Description is required" });
    }
    if (!category) {
        errors.push({ field: "category", message: "Category is required" });
    }
    if (!date) {
        errors.push({ field: "date", message: "Date is required" });
    }
    if (!location) {
        errors.push({ field: "location", message: "Location is required" });
    }
    if (typeof total_seats !== "number" || !Number.isInteger(total_seats) || total_seats <= 0) {
        errors.push({ field: "total_seats", message: "Must be a positive integer" });
    }
    if (typeof price !== "number" || price < 0 || Number(price.toFixed(2)) !== price) {
        errors.push({ field: "price", message: "Must be valid price" });
    }

    if (errors.length > 0) {
        throw new AppError("Validation Error", 400, errors);
    }

    const result = await pool.query(`
        INSERT INTO events (
        title, description, category, date, location,
        total_seats, available_seats, price, organizer_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
        RETURNING *
        `,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
            organizerId,
        ],
    );

    return result.rows[0];
};

const getAllEvents = async (search?: string) => {
    if (search) {
        const result = await pool.query(
        `
        SELECT id, title, description, category, date, location,
                total_seats, available_seats, price, organizer_id,
                created_at, updated_at
        FROM events
        WHERE title ILIKE $1 OR description ILIKE $1
        ORDER BY created_at DESC
        `,
        [`%${search}%`],
        );

        return result.rows;
    }

    const result = await pool.query(`
        SELECT id, title, description, category, date, location,
            total_seats, available_seats, price, organizer_id,
            created_at, updated_at
        FROM events
        ORDER BY created_at DESC
    `);

    return result.rows;
};

const getSingleEvent = async (id: string) => {

    if (!Number.isInteger(Number(id)) || Number(id) < 1) {
        throw new AppError("Validation Error", 400, [
            { field: "id", message: "Must be a positive integer" },
        ]);
    }

    const result = await pool.query(`
        SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            json_build_object(
                'id', u.id,
                'name', u.name,
                'email', u.email
            ) AS organizer,
            e.created_at, e.updated_at
        FROM events e
        JOIN users u ON u.id = e.organizer_id
        WHERE e.id = $1
        `,
        [id],
    );

    if (result.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }

    return result.rows[0];
};

const updateEvent = async (id: number, payload: IUpdateEventPayload,user: AuthenticatedUser) => {
    const eventId = Number(id);

    if (!Number.isInteger(eventId) || eventId < 1) {
        throw new AppError("Validation Error", 400, [
        { field: "id", message: "Must be a positive integer" },
        ]);
    }

    const eventResult = await pool.query(
        "SELECT id, organizer_id FROM events WHERE id = $1",
        [eventId],
    );

    if (eventResult.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }

    if (user.role !== "organizer" || Number(eventResult.rows[0].organizer_id) !== user.id) {
        throw new AppError("Forbidden", 403);
    }

    const body: IUpdateEventPayload = payload || {};

    const updateableColumns = [
        "title",
        "description",
        "category",
        "date",
        "location",
        "total_seats",
        "price",
    ];

    const errors: AppErrorDetail[] = [];

    for (const field of Object.keys(body)) {
        if (!updateableColumns.includes(field)) {
        errors.push({ field, message: "Field is not allowed" });
        }
    }

    const { title, description, category, date, location, total_seats, price } = body;

    if (!title && !description && !category && !date && !location && !total_seats && !price) {
        errors.push({ field: "body", message: "At least one field is required" });
    }

    let setClause = "";
    const queryValues: (string | number)[] = [];

    if (title) {
        if (typeof title !== "string") {
        errors.push({ field: "title", message: "Must be a string" });
        } else {
        queryValues.push(title);
        setClause = "title = $" + queryValues.length;
        }
    }

    if (description) {
        if (typeof description !== "string") {
        errors.push({ field: "description", message: "Must be a string" });
        } else {
        queryValues.push(description);
        if (setClause) setClause += ", ";
        setClause += "description = $" + queryValues.length;
        }
    }

    if (category) {
        if (typeof category !== "string") {
        errors.push({ field: "category", message: "Must be a string" });
        } else {
        queryValues.push(category);
        if (setClause) setClause += ", ";
        setClause += "category = $" + queryValues.length;
        }
    }

    if (date) {
        if (typeof date !== "string") {
        errors.push({ field: "date", message: "Must be a string" });
        } else {
        queryValues.push(date);
        if (setClause) setClause += ", ";
        setClause += "date = $" + queryValues.length;
        }
    }

    if (location) {
        if (typeof location !== "string") {
        errors.push({ field: "location", message: "Must be a string" });
        } else {
        queryValues.push(location);
        if (setClause) setClause += ", ";
        setClause += "location = $" + queryValues.length;
        }
    }

    if (total_seats) {
        if (
        typeof total_seats !== "number" ||
        !Number.isInteger(total_seats) ||
        total_seats < 1
        ) {
        errors.push({ field: "total_seats", message: "Must be a positive integer" });
        } else {
        queryValues.push(total_seats);
        if (setClause) setClause += ", ";
        setClause += "total_seats = $" + queryValues.length;
        }
    }

    if (price) {
        if (
        typeof price !== "number" ||
        price < 0 ||
        Number(price.toFixed(2)) !== price
        ) {
        errors.push({ field: "price", message: "Must be valid price" });
        } else {
        queryValues.push(price);
        if (setClause) setClause += ", ";
        setClause += "price = $" + queryValues.length;
        }
    }

    if (errors.length > 0) {
        throw new AppError("Validation Error", 400, errors);
    }

    if (total_seats) {
        const soldResult = await pool.query(
        "SELECT COALESCE(SUM(tickets_booked), 0) AS tickets_sold " +
            "FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
        [eventId],
        );
        const availableSeats =
        total_seats - Number(soldResult.rows[0].tickets_sold);

        if (availableSeats < 0) {
        throw new AppError("Validation Error", 400, [
            {
            field: "total_seats",
            message: "Cannot be lower than confirmed tickets sold",
            },
        ]);
        }

        queryValues.push(availableSeats);
        if (setClause) setClause += ", ";
        setClause += "available_seats = $" + queryValues.length;
    }

    queryValues.push(eventId);
    const updateQuery =
        "UPDATE events SET " +
        setClause +
        ", updated_at = NOW() WHERE id = $" +
        queryValues.length +
        " RETURNING id, title, description, category, date, location, " +
        "total_seats, available_seats, price, organizer_id, created_at, updated_at";

    const result = await pool.query(updateQuery, queryValues);
    return result.rows[0];
};

const deleteEvent = async (id: number, user: AuthenticatedUser) => {
    const eventId = Number(id);

    if (!Number.isInteger(eventId) || eventId < 1) {
        throw new AppError("Validation Error", 400, [
        { field: "id", message: "Must be a positive integer" },
        ]);
    }

    const eventResult = await pool.query(
        "SELECT id, organizer_id FROM events WHERE id = $1",
        [eventId],
    );

    if (eventResult.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }

    if (user.role !== "organizer" || Number(eventResult.rows[0].organizer_id) !== user.id) {
        throw new AppError("Forbidden", 403);
    }

    const bookingResult = await pool.query(`
        SELECT 1
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        LIMIT 1
        `,
        [eventId],
    );

    if (bookingResult.rows.length > 0) {
        throw new AppError(
        "Event has confirmed bookings and cannot be deleted",
        400,
        );
    }

    const result = await pool.query(
        "DELETE FROM events WHERE id = $1 RETURNING id",
        [eventId],
    );

    if (result.rows.length === 0) {
        throw new AppError("Event not found", 404);
    }
};

export const eventService = {
    createEvent,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
};
