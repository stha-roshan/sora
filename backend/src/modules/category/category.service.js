import prisma from "../../lib/prisma.js";
import ApiError  from "../../utils/ApiError.js";

// case-insensitive duplicate check ("React" vs "react")
const assertNameFree = async (name, excludeId) => {
  const existing = await prisma.category.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(excludeId && { NOT: { id: excludeId } }),
    },
    select: { id: true },
  });
  if (existing) throw new ApiError(409, "Category already exists");
};

export const listCategories = async ({ includeInactive = false } = {}) => {
  return prisma.category.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, isActive: true },
  });
};

export const createCategory = async ({ name }) => {
  await assertNameFree(name);
  return prisma.category.create({
    data: { name },
    select: { id: true, name: true, isActive: true },
  });
};

export const updateCategory = async (id, { name, isActive }) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw new ApiError(404, "Category not found");

  if (name !== undefined) await assertNameFree(name, id);

  return prisma.category.update({
    where: { id },
    data: { name, isActive },
    select: { id: true, name: true, isActive: true },
  });
};