import * as skillService from "./skill.service.js";
import ApiResponse  from "../../utils/ApiResponse.js";
import asyncHandler  from "../../utils/asyncHandler.js";

export const list = asyncHandler(async (req, res) => {
  const includeInactive =
    req.user.role === "ADMIN" && req.query.includeInactive === "true";
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : undefined;

  const data = await skillService.listSkills({ includeInactive, search });
  res.status(200).json(new ApiResponse(200, data, "Skills fetched"));
});

export const create = asyncHandler(async (req, res) => {
  const data = await skillService.createSkill(req.body);
  res.status(201).json(new ApiResponse(201, data, "Skill created"));
});

export const update = asyncHandler(async (req, res) => {
  const data = await skillService.updateSkill(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, data, "Skill updated"));
});