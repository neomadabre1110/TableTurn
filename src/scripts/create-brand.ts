import "dotenv/config";
import { prisma } from "../config/prisma";

async function main() {
  // Remove the incorrect development record
  await prisma.brand.deleteMany({
    where: {
      companyId: "bowlful-kitchens",
      slug: "bowlful",
      id: "",
    },
  });

  // Create a fresh Brand record
  const brand = await prisma.brand.create({
    data: {
      companyId: "bowlful-kitchens",
      name: "Bowlful",
      slug: "bowlful",
      color: "#FF6B35",
    },
  });

  console.log("Brand created successfully:");
  console.log(brand);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });