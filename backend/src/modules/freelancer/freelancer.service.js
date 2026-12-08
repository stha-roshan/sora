import prisma from "../../lib/prisma.js";
import ApiError  from "../../utils/ApiError.js";
import { getFreelancerCompleteness } from "./freelancer.completeness.js";

const profileInclude = {
  category: { select: { id: true, name: true, isActive: true } },
  skills: { select: { skill: { select: { id: true, name: true, isActive: true } } } },
};

// Shape returned to the client. profile can be null (no row yet).
const formatProfile = (profile) => {
  const { complete, missing } = getFreelancerCompleteness(profile);
  return {
    bio: profile?.bio ?? null,
    hourlyRate: profile?.hourlyRate != null ? Number(profile.hourlyRate) : null,
    category: profile?.category
      ? { id: profile.category.id, name: profile.category.name }
      : null,
    skills: (profile?.skills ?? [])
      .filter((s) => s.skill.isActive)
      .map((s) => ({ id: s.skill.id, name: s.skill.name })),
    setupComplete: complete,
    missing,
  };
};

// Recalculates setupCompletedAt. Only writes when the state actually changed.
const syncSetupFlag = async (tx, profileId) => {
  const profile = await tx.freelancerProfile.findUnique({
    where: { id: profileId },
    include: profileInclude,
  });

  const { complete } = getFreelancerCompleteness(profile);
  const wasComplete = profile.setupCompletedAt !== null;

  if (complete === wasComplete) return profile;

  return tx.freelancerProfile.update({
    where: { id: profileId },
    data: { setupCompletedAt: complete ? new Date() : null },
    include: profileInclude,
  });
};

export const getMyProfile = async (userId) => {
  const existing = await prisma.freelancerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  // no row yet: show an empty profile with everything missing
  if (!existing) return formatProfile(null);

  const profile = await prisma.$transaction((tx) => syncSetupFlag(tx, existing.id));
  return formatProfile(profile);
};

export const updateMyProfile = async (userId, { bio, hourlyRate, categoryId }) => {
  if (categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, isActive: true },
      select: { id: true },
    });
    if (!category) throw new ApiError(400, "Selected category is not available");
  }

  const rate =
    hourlyRate === undefined ? undefined : Math.round(hourlyRate * 100) / 100;

  const profile = await prisma.$transaction(async (tx) => {
    const saved = await tx.freelancerProfile.upsert({
      where: { userId },
      update: { bio, hourlyRate: rate, categoryId }, // undefined fields are left unchanged
      create: { userId, bio, hourlyRate: rate, categoryId },
      select: { id: true },
    });
    return syncSetupFlag(tx, saved.id);
  });

  return formatProfile(profile);
};

export const updateMySkills = async (userId, { skillIds }) => {
  const ids = [...new Set(skillIds)]; // remove duplicates

  if (ids.length > 0) {
    const found = await prisma.skill.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true },
    });
    if (found.length !== ids.length) {
      throw new ApiError(400, "One or more skills are invalid or unavailable");
    }
  }

  const profile = await prisma.$transaction(async (tx) => {
    // skills can be set before the rest of the profile exists
    const saved = await tx.freelancerProfile.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true },
    });

    await tx.freelancerSkill.deleteMany({ where: { freelancerId: saved.id } });
    if (ids.length > 0) {
      await tx.freelancerSkill.createMany({
        data: ids.map((skillId) => ({ freelancerId: saved.id, skillId })),
      });
    }

    return syncSetupFlag(tx, saved.id);
  });

  return formatProfile(profile);
};

export const addMySkills = async (userId, { skillIds }) => {
  const ids = [...new Set(skillIds)];

  const found = await prisma.skill.findMany({
    where: { id: { in: ids }, isActive: true },
    select: { id: true },
  });
  if (found.length !== ids.length) {
    throw new ApiError(400, "One or more skills are invalid or unavailable");
  }

  const profile = await prisma.$transaction(async (tx) => {
    const saved = await tx.freelancerProfile.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true },
    });

    const current = await tx.freelancerSkill.findMany({
      where: { freelancerId: saved.id },
      select: { skillId: true },
    });
    const currentIds = new Set(current.map((c) => c.skillId));
    const newIds = ids.filter((id) => !currentIds.has(id));

    if (current.length + newIds.length > 15) {
      throw new ApiError(400, "You can select at most 15 skills");
    }

    if (newIds.length > 0) {
      await tx.freelancerSkill.createMany({
        data: newIds.map((skillId) => ({ freelancerId: saved.id, skillId })),
        skipDuplicates: true,
      });
    }

    return syncSetupFlag(tx, saved.id);
  });

  return formatProfile(profile);
};

export const removeMySkill = async (userId, skillId) => {
  const row = await prisma.freelancerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!row) throw new ApiError(404, "Skill not found on your profile");

  const profile = await prisma.$transaction(async (tx) => {
    const { count } = await tx.freelancerSkill.deleteMany({
      where: { freelancerId: row.id, skillId },
    });
    if (count === 0) throw new ApiError(404, "Skill not found on your profile");

    return syncSetupFlag(tx, row.id);
  });

  return formatProfile(profile);
};