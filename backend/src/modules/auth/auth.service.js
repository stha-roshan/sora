import bcrypt from "bcrypt";
import prisma from "../../lib/prisma.js";
import jwt from "jsonwebtoken";
import ApiError  from "../../utils/ApiError.js"

const SALT_ROUNDS = 12;

export const registerUser = async ({ name, email, phone, password, address, role }) => {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone }] },
    select: { email: true },
  });

  if (existing) {
    const field = existing.email === email ? "Email" : "Phone number";
    throw new ApiError(409, `${field} is already registered`);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    return await prisma.user.create({
      data: { name, email, phone, passwordHash, address, role },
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
  } catch (err) {
    // two requests racing past the check above: the DB unique constraint still protects you
    if (err.code === "P2002") {
      throw new ApiError(409, "Email or phone number is already registered");
    }
    throw err;
  }
};


export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });

  // same message for "no such email" and "wrong password"
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new ApiError(401, "Invalid email or password");

  if (!user.isActive) throw new ApiError(403, "Your account has been deactivated");

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );

  const { passwordHash, ...safeUser } = user;
  return { token, user: safeUser };
};