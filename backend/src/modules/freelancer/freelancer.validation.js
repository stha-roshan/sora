import { z } from "zod";

// Every field is optional so each setup step can be saved separately,
// but at least one must be sent.
export const updateProfileSchema = z
  .object({
    bio: z.string().trim().min(20, "Bio must be at least 20 characters").max(1000),
    hourlyRate: z.number().positive("Rate must be positive").max(100000),
    categoryId: z.string().uuid("Invalid category id"),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one field to update",
  });

export const updateSkillsSchema = z.object({
  skillIds: z
    .array(z.string().uuid("Invalid skill id"))
    .max(15, "You can select at most 15 skills"),
});

export const addSkillsSchema = z.object({
  skillIds: z
    .array(z.string().uuid("Invalid skill id"))
    .min(1, "Provide at least one skill")
    .max(15),
});