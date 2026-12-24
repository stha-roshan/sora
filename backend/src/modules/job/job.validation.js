import { z } from "zod";

export const listJobsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional(),
  categoryId: z.string().uuid("Invalid category id").optional(),
  budgetType: z.enum(["FIXED", "HOURLY"]).optional(),
});

export const createJobSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(120),
  description: z
    .string()
    .trim()
    .min(30, "Description must be at least 30 characters")
    .max(5000),
  categoryId: z.string().uuid("Invalid category id"),
  skillIds: z
    .array(z.string().uuid("Invalid skill id"))
    .min(1, "Select at least one skill")
    .max(10, "You can select at most 10 skills"),
  budgetType: z.enum(["FIXED", "HOURLY"]),
  budgetAmount: z.number().positive("Budget must be positive").max(10000000),
  // ISO date or datetime string, optional, must be in the future
  deadline: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Invalid deadline date")
    .refine((v) => !v || Date.parse(v) > Date.now(), "Deadline must be in the future"),
});

export const listMyJobsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(["OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
});