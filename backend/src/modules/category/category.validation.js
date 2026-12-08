import { z } from "zod";

const name = z.string().trim().min(2, "Name is too short").max(60);

export const createCategorySchema = z.object({ name });

export const updateCategorySchema = z
  .object({
    name: name.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one field to update",
  });