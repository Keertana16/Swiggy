import { prisma } from '../src/utils/prisma';
import { ensureDemoUserExists } from '../src/services/seedService';

async function main() {
  console.log('Seeding BudgetBite AI database...');
  const demoUser = await ensureDemoUserExists();
  const restaurantCount = await prisma.restaurant.count();
  const foodCount = await prisma.foodItem.count();
  console.log(
    `Seeded ${restaurantCount} restaurants, ${foodCount} menu items, and demo student (${demoUser.email}).`
  );
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
