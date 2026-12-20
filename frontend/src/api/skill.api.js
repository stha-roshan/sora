import api, { unwrapApiPayload } from "./axios";

export async function getSkills(search = "") {
  const params = {};
  if (search.trim()) {
    params.search = search.trim();
  }
  const response = await api.get("/skills", { params });
  const payload = unwrapApiPayload(response.data);
  return Array.isArray(payload) ? payload : [];
}
