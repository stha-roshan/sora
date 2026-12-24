import * as jobService from "./job.service.js";
import { listJobsQuerySchema } from "./job.validation.js";
import ApiError  from "../../utils/ApiError.js";
import ApiResponse  from "../../utils/ApiResponse.js";
import asyncHandler  from "../../utils/asyncHandler.js";

export const list = asyncHandler(async (req, res) => {
  const parsed = listJobsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join(", ");
    throw new ApiError(400, message);
  }

  const data = await jobService.listJobs(parsed.data);
  res.status(200).json(new ApiResponse(200, data, "Jobs fetched"));
});

export const getOne = asyncHandler(async (req, res) => {
  const data = await jobService.getJobById(req.params.id);
  res.status(200).json(new ApiResponse(200, data, "Job fetched"));
});

import { listMyJobsQuerySchema } from "./job.validation.js";

const parseQuery = (schema, query) => {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join(", ");
    throw new ApiError(400, message);
  }
  return parsed.data;
};

export const create = asyncHandler(async (req, res) => {
  const data = await jobService.createJob(req.user.id, req.body);
  res.status(201).json(new ApiResponse(201, data, "Job created"));
});

export const listMine = asyncHandler(async (req, res) => {
  const query = parseQuery(listMyJobsQuerySchema, req.query);
  const data = await jobService.listMyJobs(req.user.id, query);
  res.status(200).json(new ApiResponse(200, data, "Your jobs fetched"));
});