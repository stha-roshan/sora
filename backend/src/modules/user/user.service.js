import prisma from "../../lib/prisma.js";
import ApiError  from "../../utils/ApiError.js";

export const getMyAccount = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user) throw new ApiError(404, "User not found");
  return user;
};