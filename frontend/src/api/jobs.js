import api, { unwrapApiPayload } from "./axios";

function buildQueryParams(params = {}) {
  const cleaned = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) continue;
      cleaned[key] = trimmed;
      continue;
    }
    cleaned[key] = value;
  }

  return cleaned;
}

export async function getJobs(params = {}, { signal } = {}) {
  const cleanedParams = buildQueryParams(params);
  const response = await api.get("/jobs", {
    params: cleanedParams,
    signal,
  });
  return unwrapApiPayload(response.data);
}

export async function getMyJobs(params = {}, { signal } = {}) {
  const cleanedParams = buildQueryParams(params);
  const response = await api.get("/jobs/mine", {
    params: cleanedParams,
    signal,
  });
  return unwrapApiPayload(response.data);
}

export async function getJobById(id, { signal } = {}) {
  const response = await api.get(`/jobs/${encodeURIComponent(id)}`, {
    signal,
  });
  return unwrapApiPayload(response.data);
}

export async function createJob(data) {
  const response = await api.post("/jobs", data);
  return unwrapApiPayload(response.data);
}
