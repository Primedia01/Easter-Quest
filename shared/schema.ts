import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const campaigns = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  totalEggs: integer("total_eggs").notNull().default(5),
  rewardType: text("reward_type").notNull().default("lucky_draw"),
  rewardDescription: text("reward_description").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const eggs = pgTable("eggs", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").notNull(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  locationName: text("location_name").notNull(),
  locationHint: text("location_hint").notNull(),
  eggMessage: text("egg_message").notNull(),
  eggColor: text("egg_color").notNull().default("#FFD700"),
  orderIndex: integer("order_index").notNull().default(0),
});

export const participants = pgTable("participants", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  sessionToken: varchar("session_token", { length: 64 }).notNull().unique(),
  isComplete: boolean("is_complete").notNull().default(false),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const scans = pgTable("scans", {
  id: serial("id").primaryKey(),
  participantId: integer("participant_id").notNull(),
  eggId: integer("egg_id").notNull(),
  scannedAt: timestamp("scanned_at").defaultNow(),
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({ id: true, createdAt: true });
export const insertEggSchema = createInsertSchema(eggs).omit({ id: true });
export const insertParticipantSchema = createInsertSchema(participants).omit({ id: true, isComplete: true, completedAt: true, createdAt: true });
export const insertScanSchema = createInsertSchema(scans).omit({ id: true, scannedAt: true });

export const registerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  campaignId: z.number(),
});

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Egg = typeof eggs.$inferSelect;
export type InsertEgg = z.infer<typeof insertEggSchema>;
export type Participant = typeof participants.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Scan = typeof scans.$inferSelect;
export type InsertScan = z.infer<typeof insertScanSchema>;
