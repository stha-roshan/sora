import * as freelancerService from "./freelancer.service.js";
import ApiResponse  from "../../utils/ApiResponse.js";
import asyncHandler  from "../../utils/asyncHandler.js";

export const getProfile = asyncHandler(async (req, res) => {
  const data = await freelancerService.getMyProfile(req.user.id);
  res.status(200).json(new ApiResponse(200, data, "Profile fetched"));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const data = await freelancerService.updateMyProfile(req.user.id, req.body);
  res.status(200).json(new ApiResponse(200, data, "Profile updated"));
});

export const updateSkills = asyncHandler(async (req, res) => {
  const data = await freelancerService.updateMySkills(req.user.id, req.body);
  res.status(200).json(new ApiResponse(200, data, "Skills updated"));
});

export const addSkills = asyncHandler(async (req, res) => {
  const data = await freelancerService.addMySkills(req.user.id, req.body);
  res.status(200).json(new ApiResponse(200, data, "Skills added"));
});

export const removeSkill = asyncHandler(async (req, res) => {
  const data = await freelancerService.removeMySkill(req.user.id, req.params.skillId);
  res.status(200).json(new ApiResponse(200, data, "Skill removed"));
});