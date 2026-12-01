import { pool } from "../../config/db";
import { AppError, type AppErrorDetail } from "../../utils/appError";
import type { ICreateEventPayload } from "./event.interface";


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

export const eventService = {
    createEvent,
    getAllEvents,
    getSingleEvent,
};
