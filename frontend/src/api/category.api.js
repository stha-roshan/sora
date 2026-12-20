import api, { unwrapApiPayload } from "./axios";

export async function getCategories() {
  const response = await api.get("/categories");
  const payload = unwrapApiPayload(response.data);
  return Array.isArray(payload) ? payload : [];
}
