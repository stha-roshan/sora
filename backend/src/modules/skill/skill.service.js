import prisma from "../../lib/prisma.js";
import ApiError  from "../../utils/ApiError.js";

const assertNameFree = async (name, excludeId) => {
  const existing = await prisma.skill.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(excludeId && { NOT: { id: excludeId } }),
    },
    select: { id: true },
  });
  if (existing) throw new ApiError(409, "Skill already exists");
};

export const listSkills = async ({ includeInactive = false, search } = {}) => {
  return prisma.skill.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(search && { name: { contains: search, mode: "insensitive" } }),
    },
    orderBy: { name: "asc" },
    select: { id: true, name: true, isActive: true },
  });
};

export const createSkill = async ({ name }) => {
  await assertNameFree(name);
  return prisma.skill.create({
    data: { name },
    select: { id: true, name: true, isActive: true },
  });
};

export const updateSkill = async (id, { name, isActive }) => {
  const skill = await prisma.skill.findUnique({ where: { id } });
  if (!skill) throw new ApiError(404, "Skill not found");

  if (name !== undefined) await assertNameFree(name, id);

  return prisma.skill.update({
    where: { id },
    data: { name, isActive },
    select: { id: true, name: true, isActive: true },
  });
};