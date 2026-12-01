import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import { AppError, type AppErrorDetail } from "../../utils/appError";
import type { ISignupPayload } from "./auth.interface";

const createUserIntoDB = async (payload: ISignupPayload) => {
  const name = payload.name?.trim() ?? "";
  const email = payload.email?.trim() ?? "";
  const password = payload.password ?? "";
  const role = payload.role === undefined ? "attendee" : payload.role;
  const errors: AppErrorDetail[] = [];

  if (!name) {
    errors.push({ field: "name", message: "Name is required" });
  }
  if (!email) {
    errors.push({ field: "email", message: "Email is required" });
  }
  if (!password) {
    errors.push({ field: "password", message: "Password is required" });
  }
  if (role !== "attendee" && role !== "organizer") {
    errors.push({ field: "role", message: "Role must be attendee or organizer" });
  }

  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const userRole = role === "organizer" ? "organizer" : "attendee";
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email],
  );

  if (existingUser.rows.length > 0) {
    throw new AppError("Email already registered", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, userRole],
  );

  return result.rows[0];
};

export const authService = {
  createUserIntoDB,
};
