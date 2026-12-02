import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, "Invalid phone number"),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  address: z.string().trim().max(255).optional(),
  // ADMIN is intentionally not allowed here
  role: z.enum(["CLIENT", "FREELANCER"]),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});