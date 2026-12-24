import bcrypt from "bcrypt";
import prisma from "../src/lib/prisma.js";

const DEMO_CLIENT = {
  name: "Demo Client",
  email: "demo.client@sora.test",
  phone: "9800000099",
  password: "demoClient123",
};

const jobs = [
  {
    title: "Build a landing page for a trekking company",
    description: "Need a responsive landing page with a booking enquiry form for a Pokhara-based trekking agency. Design is provided in Figma.",
    category: "Web Development", budgetType: "FIXED", budgetAmount: 25000, days: 14,
    skills: ["React", "JavaScript", "Figma"],
  },
  {
    title: "REST API for an inventory system",
    description: "Design and build a REST API with authentication, product and stock endpoints, and PostgreSQL storage. Documentation required.",
    category: "Web Development", budgetType: "FIXED", budgetAmount: 60000, days: 30,
    skills: ["Node.js", "PostgreSQL", "JavaScript"],
  },
  {
    title: "Fix bugs in an existing React dashboard",
    description: "Our admin dashboard has several rendering and state bugs. Looking for someone to review, fix and write short notes on each fix.",
    category: "Web Development", budgetType: "HOURLY", budgetAmount: 900, days: 10,
    skills: ["React", "TypeScript"],
  },
  {
    title: "WordPress site for a local bakery",
    description: "Set up a simple WordPress site with a menu page, gallery and contact form. Basic SEO setup included.",
    category: "Web Development", budgetType: "FIXED", budgetAmount: 18000, days: 12,
    skills: ["WordPress", "SEO"],
  },
  {
    title: "Logo and brand kit for a coffee shop",
    description: "Create a logo, colour palette and typography guide for a new cafe in Kathmandu. Three concepts, two revision rounds.",
    category: "Graphic Design", budgetType: "FIXED", budgetAmount: 15000, days: 10,
    skills: ["Illustrator", "Photoshop"],
  },
  {
    title: "Social media banners for a festival campaign",
    description: "Ten banner designs for Facebook and Instagram, with editable source files delivered.",
    category: "Graphic Design", budgetType: "FIXED", budgetAmount: 8000, days: 7,
    skills: ["Photoshop", "Illustrator"],
  },
  {
    title: "Mobile app UI design for a delivery service",
    description: "Design 12 key screens for a parcel delivery app, with a clickable prototype. Research and user flow included.",
    category: "Graphic Design", budgetType: "HOURLY", budgetAmount: 1200, days: 21,
    skills: ["Figma", "UI/UX Design"],
  },
  {
    title: "Write 8 blog posts about personal finance",
    description: "Original, well researched articles of about 1000 words each, aimed at young professionals in Nepal. SEO optimised.",
    category: "Content Writing", budgetType: "FIXED", budgetAmount: 16000, days: 20,
    skills: ["Content Writing", "SEO"],
  },
  {
    title: "Product descriptions for an online store",
    description: "Write 60 short product descriptions for a handicraft e-commerce store. Tone: warm and professional.",
    category: "Content Writing", budgetType: "HOURLY", budgetAmount: 500, days: 8,
    skills: ["Content Writing"],
  },
  {
    title: "Data cleaning script in Python",
    description: "Clean and merge several messy CSV exports into one tidy dataset, with a re-runnable script and a short README.",
    category: "Data & Automation", budgetType: "FIXED", budgetAmount: 12000, days: 9,
    skills: ["Python", "PostgreSQL"],
  },
];

// Reuses a category or skill if it already exists (case-insensitive), otherwise creates it
const findOrCreate = async (model, name) => {
  const existing = await prisma[model].findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });
  return existing ?? prisma[model].create({ data: { name } });
};

const main = async () => {
  const client = await prisma.user.upsert({
    where: { email: DEMO_CLIENT.email },
    update: {},
    create: {
      name: DEMO_CLIENT.name,
      email: DEMO_CLIENT.email,
      phone: DEMO_CLIENT.phone,
      passwordHash: await bcrypt.hash(DEMO_CLIENT.password, 12),
      role: "CLIENT",
    },
  });

  // re-running the script resets the demo jobs instead of duplicating them
  await prisma.job.deleteMany({ where: { clientId: client.id } });

  for (const job of jobs) {
    const category = await findOrCreate("category", job.category);
    const skills = [];
    for (const name of job.skills) skills.push(await findOrCreate("skill", name));

    await prisma.job.create({
      data: {
        clientId: client.id,
        title: job.title,
        description: job.description,
        categoryId: category.id,
        budgetType: job.budgetType,
        budgetAmount: job.budgetAmount,
        deadline: new Date(Date.now() + job.days * 24 * 60 * 60 * 1000),
        skills: { create: skills.map((s) => ({ skillId: s.id })) },
      },
    });
  }

  console.log(`Seeded ${jobs.length} jobs for ${DEMO_CLIENT.email}`);
};

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());