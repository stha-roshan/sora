import api, { unwrapApiPayload } from "./axios";

export async function registerUser(payload) {
  const response = await api.post("/auth/register", payload);
  return unwrapApiPayload(response.data);
}

export async function loginUser(credentials) {
  const response = await api.post("/auth/login", credentials);
  return unwrapApiPayload(response.data);
}
