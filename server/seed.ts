import { storage } from "./storage";
import { log } from "./index";

export async function seedDatabase() {
  try {
    const existing = await storage.getActiveCampaign();
    if (existing) {
      log("Seed data already exists, skipping");
      return;
    }

    log("Seeding database with sample data...");

    const campaign = await storage.createCampaign({
      name: "Easter Egg Hunt 2025",
      description: "Find all the hidden Easter eggs around the shopping centre and win amazing prizes!",
      totalEggs: 6,
      rewardType: "lucky_draw",
      rewardDescription: "Find all 6 eggs to be entered into our Grand Prize Lucky Draw! Win shopping vouchers worth up to $500, Easter hampers, and more!",
      isActive: true,
    });

    const eggsData = [
      {
        code: "egg-fountain",
        locationName: "Grand Fountain",
        locationHint: "Look near the sparkling water feature on Ground Floor",
        eggMessage: "Splish splash! You found the Golden Fountain Egg! Legend says it grants wishes!",
        eggColor: "#FFD700",
        orderIndex: 1,
      },
      {
        code: "egg-foodcourt",
        locationName: "Food Court",
        locationHint: "Check near where delicious aromas fill the air on Level 2",
        eggMessage: "Yummy! This egg smells like chocolate! The Food Court Egg is yours!",
        eggColor: "#FF69B4",
        orderIndex: 2,
      },
      {
        code: "egg-bookstore",
        locationName: "The Bookstore",
        locationHint: "Between the shelves of stories and adventures",
        eggMessage: "A well-read egg! This one was hiding behind a bestseller!",
        eggColor: "#87CEEB",
        orderIndex: 3,
      },
      {
        code: "egg-garden",
        locationName: "Indoor Garden",
        locationHint: "Among the greenery and flowers near the west wing",
        eggMessage: "Blooming brilliant! You found the Garden Egg nestled in the flowers!",
        eggColor: "#98FB98",
        orderIndex: 4,
      },
      {
        code: "egg-cinema",
        locationName: "Cinema Entrance",
        locationHint: "Where movie magic begins on Level 3",
        eggMessage: "Lights, camera, EGG-tion! You're a star egg hunter!",
        eggColor: "#DDA0DD",
        orderIndex: 5,
      },
      {
        code: "egg-playland",
        locationName: "Kids Playland",
        locationHint: "Where the little ones love to play and laugh",
        eggMessage: "Fun times! The Playland Egg was having a blast on the slide!",
        eggColor: "#FFA07A",
        orderIndex: 6,
      },
    ];

    for (const eggData of eggsData) {
      await storage.createEgg({
        campaignId: campaign.id,
        ...eggData,
      });
    }

    log(`Seeded campaign "${campaign.name}" with ${eggsData.length} eggs`);
  } catch (err) {
    log(`Seed error: ${err}`);
  }
}
