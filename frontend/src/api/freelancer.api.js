import api, { unwrapApiPayload } from "./axios";

export async function getMyProfile() {
  const response = await api.get("/freelancers/me/profile");
  return unwrapApiPayload(response.data);
}

export async function updateMyProfile(payload) {
  const response = await api.put("/freelancers/me/profile", payload);
  return unwrapApiPayload(response.data);
}

export async function updateMySkills(skillIds) {
  const response = await api.put("/freelancers/me/skills", { skillIds });
  return unwrapApiPayload(response.data);
}
