import axios from "axios";

export const TOKEN_STORAGE_KEY = "sora_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:1147/api",
  headers: {
    "Content-Type": "application/json",
  },
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

/**
 * Unwraps the actual payload from backend ApiResponse objects.
 * Auth endpoints place payload in `data`, while user/category/skill/freelancer
 * controllers pass payload as the second constructor arg (`message`).
 */
export function unwrapApiPayload(responseBody) {
  if (!responseBody || typeof responseBody !== "object") {
    return responseBody;
  }
  if (
    responseBody.data !== undefined &&
    responseBody.data !== null &&
    typeof responseBody.data !== "string"
  ) {
    return responseBody.data;
  }
  if (
    responseBody.message !== undefined &&
    responseBody.message !== null &&
    typeof responseBody.message !== "string"
  ) {
    return responseBody.message;
  }
  return responseBody.data ?? responseBody;
}

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isLoginAttempt = requestUrl.includes("/auth/login");

    if (status === 401 && !isLoginAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (unauthorizedHandler) {
        unauthorizedHandler();
      } else if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

export default api;
