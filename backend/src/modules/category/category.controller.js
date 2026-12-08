import * as categoryService from "./category.service.js";
import ApiResponse  from "../../utils/ApiResponse.js";
import asyncHandler  from "../../utils/asyncHandler.js";

export const list = asyncHandler(async (req, res) => {
  // only admins can see disabled categories
  const includeInactive =
    req.user.role === "ADMIN" && req.query.includeInactive === "true";
  const data = await categoryService.listCategories({ includeInactive });
  res.status(200).json(new ApiResponse(200, data, "Categories fetched"));
});

export const create = asyncHandler(async (req, res) => {
  const data = await categoryService.createCategory(req.body);
  res.status(201).json(new ApiResponse(201, data, "Category created"));
});

export const update = asyncHandler(async (req, res) => {
  const data = await categoryService.updateCategory(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, data, "Category updated"));
});
