import { z } from "zod";

const name = z.string().trim().min(1, "Name is required").max(60);

export const createSkillSchema = z.object({ name });

export const updateSkillSchema = z
  .object({
    name: name.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one field to update",
  });