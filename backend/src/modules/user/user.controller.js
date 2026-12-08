import * as userService from "./user.service.js";
import ApiResponse  from "../../utils/ApiResponse.js";
import asyncHandler  from "../../utils/asyncHandler.js";

export const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getMyAccount(req.user.id);
  res.status(200).json(new ApiResponse(200, user, "User fetched successfully"));
});