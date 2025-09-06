import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create sample loot table
  const lootTable = await prisma.lootTable.create({
    data: {
      entries: {
        create: [
          {
            itemDef: {
              create: {
                slot: 'WEAPON',
                name: 'Rusty Sword',
                rarity: 'COMMON',
                minRoll: 1,
                maxRoll: 5,
                affixPool: []
              }
            },
            weight: 80
          },
          {
            itemDef: {
              create: {
                slot: 'RING',
                name: 'Lucky Ring',
                rarity: 'RARE',
                minRoll: 5,
                maxRoll: 10,
                affixPool: ['+CritChance']
              }
            },
            weight: 20
          }
        ]
      }
    }
  });

  // Create a boss linked to loot table
  const boss = await prisma.boss.create({
    data: {
      name: 'Training Dummy',
      tier: 1,
      baseHP: 1000,
      baseATK: 10,
      lootTableId: lootTable.id
    }
  });

  // Create a guild
  const guild = await prisma.guild.create({
    data: {
      name: 'Adventurers',
      hallLevel: 1,
      bankGold: 0
    }
  });

  // Create a raid instance
  const raid = await prisma.raidInstance.create({
    data: {
      bossId: boss.id,
      type: 'GUILD',
      hp: boss.baseHP,
      endsAt: new Date(Date.now() + 1000 * 60 * 60), // 1h from now
      guildId: guild.id
    }
  });

  console.log('Seed complete!');
  console.log({ boss, guild, raid });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
