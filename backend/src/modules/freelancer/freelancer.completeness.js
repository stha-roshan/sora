// Pure function: takes a profile loaded with category and skills,
// returns which required parts are still missing.
export const getFreelancerCompleteness = (profile) => {
  const missing = [];

  if (!profile?.bio) missing.push("bio");
  if (!profile?.category?.isActive) missing.push("category");
  if (profile?.hourlyRate == null) missing.push("hourlyRate");

  const activeSkills = profile?.skills?.filter((s) => s.skill.isActive) ?? [];
  if (activeSkills.length === 0) missing.push("skills");

  return { complete: missing.length === 0, missing };
};