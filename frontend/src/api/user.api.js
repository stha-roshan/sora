import api, { unwrapApiPayload } from "./axios";

export async function getMe() {
  const response = await api.get("/users/me");
  return unwrapApiPayload(response.data);
}
