import {
  type Campaign, type InsertCampaign,
  type Egg, type InsertEgg,
  type Participant, type InsertParticipant,
  type Scan, type InsertScan,
  campaigns, eggs, participants, scans,
} from "@shared/schema";
import { eq, and, count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { randomBytes } from "crypto";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL! });
const db = drizzle(pool);

export interface IStorage {
  getCampaign(id: number): Promise<Campaign | undefined>;
  getActiveCampaign(): Promise<Campaign | undefined>;
  getAllCampaigns(): Promise<Campaign[]>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: number, data: Partial<InsertCampaign>): Promise<Campaign | undefined>;

  getEgg(id: number): Promise<Egg | undefined>;
  getEggByCode(code: string): Promise<Egg | undefined>;
  getEggsByCampaign(campaignId: number): Promise<Egg[]>;
  createEgg(egg: InsertEgg): Promise<Egg>;
  updateEgg(id: number, data: Partial<InsertEgg>): Promise<Egg | undefined>;
  deleteEgg(id: number): Promise<void>;

  getParticipant(id: number): Promise<Participant | undefined>;
  getParticipantByToken(token: string): Promise<Participant | undefined>;
  getParticipantsByCampaign(campaignId: number): Promise<Participant[]>;
  createParticipant(participant: InsertParticipant): Promise<Participant>;
  markComplete(participantId: number): Promise<void>;

  getScansByParticipant(participantId: number): Promise<Scan[]>;
  createScan(scan: InsertScan): Promise<Scan>;
  hasScan(participantId: number, eggId: number): Promise<boolean>;

  getParticipantCount(campaignId: number): Promise<number>;
  getCompletedCount(campaignId: number): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  async getCampaign(id: number): Promise<Campaign | undefined> {
    const [result] = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return result;
  }

  async getActiveCampaign(): Promise<Campaign | undefined> {
    const [result] = await db.select().from(campaigns).where(eq(campaigns.isActive, true)).limit(1);
    return result;
  }

  async getAllCampaigns(): Promise<Campaign[]> {
    return db.select().from(campaigns);
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const [result] = await db.insert(campaigns).values(campaign).returning();
    return result;
  }

  async updateCampaign(id: number, data: Partial<InsertCampaign>): Promise<Campaign | undefined> {
    const [result] = await db.update(campaigns).set(data).where(eq(campaigns.id, id)).returning();
    return result;
  }

  async getEgg(id: number): Promise<Egg | undefined> {
    const [result] = await db.select().from(eggs).where(eq(eggs.id, id));
    return result;
  }

  async getEggByCode(code: string): Promise<Egg | undefined> {
    const [result] = await db.select().from(eggs).where(eq(eggs.code, code));
    return result;
  }

  async getEggsByCampaign(campaignId: number): Promise<Egg[]> {
    return db.select().from(eggs).where(eq(eggs.campaignId, campaignId));
  }

  async createEgg(egg: InsertEgg): Promise<Egg> {
    const [result] = await db.insert(eggs).values(egg).returning();
    return result;
  }

  async updateEgg(id: number, data: Partial<InsertEgg>): Promise<Egg | undefined> {
    const [result] = await db.update(eggs).set(data).where(eq(eggs.id, id)).returning();
    return result;
  }

  async deleteEgg(id: number): Promise<void> {
    await db.delete(eggs).where(eq(eggs.id, id));
  }

  async getParticipant(id: number): Promise<Participant | undefined> {
    const [result] = await db.select().from(participants).where(eq(participants.id, id));
    return result;
  }

  async getParticipantByToken(token: string): Promise<Participant | undefined> {
    const [result] = await db.select().from(participants).where(eq(participants.sessionToken, token));
    return result;
  }

  async getParticipantsByCampaign(campaignId: number): Promise<Participant[]> {
    return db.select().from(participants).where(eq(participants.campaignId, campaignId));
  }

  async createParticipant(participant: InsertParticipant): Promise<Participant> {
    const [result] = await db.insert(participants).values({
      ...participant,
      sessionToken: participant.sessionToken || randomBytes(32).toString("hex"),
    }).returning();
    return result;
  }

  async markComplete(participantId: number): Promise<void> {
    await db.update(participants).set({
      isComplete: true,
      completedAt: new Date(),
    }).where(eq(participants.id, participantId));
  }

  async getScansByParticipant(participantId: number): Promise<Scan[]> {
    return db.select().from(scans).where(eq(scans.participantId, participantId));
  }

  async createScan(scan: InsertScan): Promise<Scan> {
    const [result] = await db.insert(scans).values(scan).returning();
    return result;
  }

  async hasScan(participantId: number, eggId: number): Promise<boolean> {
    const [result] = await db.select({ cnt: count() }).from(scans)
      .where(and(eq(scans.participantId, participantId), eq(scans.eggId, eggId)));
    return (result?.cnt ?? 0) > 0;
  }

  async getParticipantCount(campaignId: number): Promise<number> {
    const [result] = await db.select({ cnt: count() }).from(participants)
      .where(eq(participants.campaignId, campaignId));
    return result?.cnt ?? 0;
  }

  async getCompletedCount(campaignId: number): Promise<number> {
    const [result] = await db.select({ cnt: count() }).from(participants)
      .where(and(eq(participants.campaignId, campaignId), eq(participants.isComplete, true)));
    return result?.cnt ?? 0;
  }
}

export const storage = new DatabaseStorage();
