import bcrypt from "bcrypt";
import prisma from "../src/lib/prisma.js";

const [name, email, phone, password] = process.argv.slice(2);

if (!name || !email || !phone || !password) {
  console.error('Usage: node --env-file=.env scripts/create-admin.js "Name" email phone password');
  process.exit(1);
}

const normalizedEmail = email.trim().toLowerCase();

const existing = await prisma.user.findFirst({
  where: { OR: [{ email: normalizedEmail }, { phone }] },
});

if (existing) {
  console.error("A user with this email or phone already exists");
  await prisma.$disconnect();
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 12);

const admin = await prisma.user.create({
  data: { name, email: normalizedEmail, phone, passwordHash, role: "ADMIN" },
  select: { id: true, email: true, role: true },
});

console.log("Admin created:", admin);
await prisma.$disconnect();

//how to run example
//use -> 
//node --env-file=.env scripts/create-admin.js "Soul" soul@admin.com 9876543210 admin101