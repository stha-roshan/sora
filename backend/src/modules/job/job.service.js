import prisma from "../../lib/prisma.js";
import ApiError  from "../../utils/ApiError.js";

const jobSelect = {
  id: true,
  title: true,
  description: true,
  budgetType: true,
  budgetAmount: true,
  deadline: true,
  status: true,
  createdAt: true,
  category: { select: { id: true, name: true } },
  client: { select: { id: true, name: true } }, // name only, never email or phone
  skills: { select: { skill: { select: { id: true, name: true } } } },
};

const formatJob = (job) => ({
  ...job,
  budgetAmount: Number(job.budgetAmount), // Decimal -> number for JSON
  skills: job.skills.map((s) => s.skill),
});

export const listJobs = async ({ page, limit, search, categoryId, budgetType }) => {
  const where = {
    status: "OPEN",
    ...(categoryId && { categoryId }),
    ...(budgetType && { budgetType }),
    ...(search && {
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ],
    }),
  };

  const [jobs, total] = await prisma.$transaction([
    prisma.job.findMany({
      where,
      select: jobSelect,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }], // id keeps paging stable
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.job.count({ where }),
  ]);

  return {
    items: jobs.map(formatJob),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

export const getJobById = async (id) => {
  const job = await prisma.job.findUnique({ where: { id }, select: jobSelect });
  if (!job) throw new ApiError(404, "Job not found");
  return formatJob(job);
};

export const createJob = async (clientId, data) => {
  const { title, description, categoryId, skillIds, budgetType, budgetAmount, deadline } = data;

  const category = await prisma.category.findFirst({
    where: { id: categoryId, isActive: true },
    select: { id: true },
  });
  if (!category) throw new ApiError(400, "Selected category is not available");

  const ids = [...new Set(skillIds)];
  const skills = await prisma.skill.findMany({
    where: { id: { in: ids }, isActive: true },
    select: { id: true },
  });
  if (skills.length !== ids.length) {
    throw new ApiError(400, "One or more skills are invalid or unavailable");
  }

  const job = await prisma.job.create({
    data: {
      clientId,
      title,
      description,
      categoryId,
      budgetType,
      budgetAmount: Math.round(budgetAmount * 100) / 100,
      deadline: deadline ? new Date(deadline) : null,
      skills: { create: ids.map((skillId) => ({ skillId })) },
    },
    select: jobSelect,
  });

  return formatJob(job);
};

export const listMyJobs = async (clientId, { page, limit, status }) => {
  const where = { clientId, ...(status && { status }) };

  const [jobs, total] = await prisma.$transaction([
    prisma.job.findMany({
      where,
      select: jobSelect,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.job.count({ where }),
  ]);

  return {
    items: jobs.map(formatJob),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};