import * as authService from "./auth.service.js";
import asyncHandler from "../../utils/asyncHandler.js";
import ApiResponse from "../../utils/ApiResponse.js"

// export const register = async (req, res, next) => {
//   try {
//     const user = await authService.registerUser(req.body);
//     res.status(201).json({ success: true, data: user });
//   } catch (err) {
//     next(err);
//   }
// };

export const register = asyncHandler(async(req, res) => {
    const user = await authService.registerUser(req.body);
    res.status(201).json(new ApiResponse(201, "User registered", user));
})

export const login = asyncHandler(async (req, res) => {
  const data = await authService.loginUser(req.body);
  res.status(200).json(new ApiResponse(200, "Login successful", data));
});