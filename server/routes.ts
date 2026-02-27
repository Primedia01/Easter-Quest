import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { registerSchema } from "@shared/schema";
import { randomBytes } from "crypto";
import QRCode from "qrcode";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Get active campaign (shopper-facing)
  app.get("/api/campaign/active", async (_req, res) => {
    try {
      const campaign = await storage.getActiveCampaign();
      if (!campaign) return res.status(404).json({ message: "No active campaign" });
      res.json(campaign);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch campaign" });
    }
  });

  // Get eggs for a campaign (public, for landing page)
  app.get("/api/campaign/:id/eggs", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      const eggsList = await storage.getEggsByCampaign(campaignId);
      res.json(eggsList);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch eggs" });
    }
  });

  // Register participant
  app.post("/api/participants/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);
      const campaign = await storage.getCampaign(data.campaignId);
      if (!campaign || !campaign.isActive) {
        return res.status(400).json({ message: "Campaign is not active" });
      }
      const sessionToken = randomBytes(32).toString("hex");
      const participant = await storage.createParticipant({
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        campaignId: data.campaignId,
        sessionToken,
      });
      res.json(participant);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Registration failed" });
    }
  });

  // Get hunt progress
  app.get("/api/hunt/:token", async (req, res) => {
    try {
      const participant = await storage.getParticipantByToken(req.params.token);
      if (!participant) return res.status(404).json({ message: "Session not found" });

      const campaign = await storage.getCampaign(participant.campaignId);
      if (!campaign) return res.status(404).json({ message: "Campaign not found" });

      const eggsList = await storage.getEggsByCampaign(campaign.id);
      const scansList = await storage.getScansByParticipant(participant.id);

      res.json({
        participant,
        campaign,
        eggs: eggsList,
        scans: scansList,
      });
    } catch (err) {
      res.status(500).json({ message: "Failed to load hunt data" });
    }
  });

  // Scan an egg
  app.post("/api/scan", async (req, res) => {
    try {
      const { code, token } = req.body;
      if (!code || !token) return res.status(400).json({ message: "Missing code or token" });

      const participant = await storage.getParticipantByToken(token);
      if (!participant) return res.status(404).json({ message: "Session not found. Please register first." });

      const egg = await storage.getEggByCode(code);
      if (!egg) return res.status(404).json({ message: "Invalid egg code" });

      if (egg.campaignId !== participant.campaignId) {
        return res.status(400).json({ message: "This egg is from a different campaign" });
      }

      const alreadyScanned = await storage.hasScan(participant.id, egg.id);

      if (!alreadyScanned) {
        await storage.createScan({ participantId: participant.id, eggId: egg.id });
      }

      const allScans = await storage.getScansByParticipant(participant.id);
      const allEggs = await storage.getEggsByCampaign(participant.campaignId);
      const found = allScans.length;
      const total = allEggs.length;
      let isComplete = false;

      if (found >= total && !participant.isComplete) {
        await storage.markComplete(participant.id);
        isComplete = true;
      } else if (participant.isComplete) {
        isComplete = true;
      }

      res.json({
        eggMessage: egg.eggMessage,
        locationName: egg.locationName,
        found,
        total,
        alreadyScanned,
        isComplete,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Scan failed" });
    }
  });

  // Get completion data
  app.get("/api/hunt/complete/:token", async (req, res) => {
    try {
      const participant = await storage.getParticipantByToken(req.params.token);
      if (!participant) return res.status(404).json({ message: "Session not found" });
      if (!participant.isComplete) return res.status(400).json({ message: "Hunt not complete" });

      const campaign = await storage.getCampaign(participant.campaignId);
      if (!campaign) return res.status(404).json({ message: "Campaign not found" });

      res.json({ participant, campaign });
    } catch (err) {
      res.status(500).json({ message: "Failed to load completion data" });
    }
  });

  // === ADMIN ROUTES ===

  app.get("/api/admin/campaigns", async (_req, res) => {
    try {
      const list = await storage.getAllCampaigns();
      res.json(list);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch campaigns" });
    }
  });

  app.post("/api/admin/campaigns", async (req, res) => {
    try {
      const campaign = await storage.createCampaign(req.body);
      res.json(campaign);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to create campaign" });
    }
  });

  app.patch("/api/admin/campaigns/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const campaign = await storage.updateCampaign(id, req.body);
      if (!campaign) return res.status(404).json({ message: "Campaign not found" });
      res.json(campaign);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to update campaign" });
    }
  });

  app.get("/api/admin/eggs/:campaignId", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.campaignId);
      const list = await storage.getEggsByCampaign(campaignId);
      res.json(list);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch eggs" });
    }
  });

  app.post("/api/admin/eggs", async (req, res) => {
    try {
      const egg = await storage.createEgg(req.body);
      res.json(egg);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to create egg" });
    }
  });

  app.patch("/api/admin/eggs/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const egg = await storage.updateEgg(id, req.body);
      if (!egg) return res.status(404).json({ message: "Egg not found" });
      res.json(egg);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to update egg" });
    }
  });

  app.delete("/api/admin/eggs/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteEgg(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete egg" });
    }
  });

  // QR code for a single egg
  app.get("/api/admin/eggs/:id/qr", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const egg = await storage.getEgg(id);
      if (!egg) return res.status(404).json({ message: "Egg not found" });

      const protocol = req.headers["x-forwarded-proto"] || "https";
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const url = `${protocol}://${host}/scan/${egg.code}`;

      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 400,
        margin: 2,
        color: { dark: "#1a5c2e", light: "#ffffff" },
      });

      const html = `<!DOCTYPE html>
<html><head><title>QR Code - ${egg.locationName}</title>
<style>body{font-family:system-ui;text-align:center;padding:40px;background:#fafafa;}
h1{color:#1a5c2e;font-size:24px;}p{color:#666;font-size:14px;}
img{margin:20px auto;display:block;border:2px solid #e5e5e5;border-radius:8px;padding:10px;background:#fff;}
.code{font-family:monospace;background:#f0f0f0;padding:4px 12px;border-radius:4px;font-size:13px;}
@media print{body{padding:20px;}}</style></head>
<body>
<h1>${egg.locationName}</h1>
<p>Scan this QR code to collect the Easter egg!</p>
<img src="${qrDataUrl}" alt="QR Code" />
<p class="code">${url}</p>
<p style="margin-top:20px;font-size:12px;color:#999;">Code: ${egg.code}</p>
</body></html>`;

      res.setHeader("Content-Type", "text/html");
      res.send(html);
    } catch (err) {
      res.status(500).json({ message: "Failed to generate QR code" });
    }
  });

  // Download all QR codes for a campaign
  app.get("/api/admin/campaigns/:id/qr-all", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      const campaign = await storage.getCampaign(campaignId);
      if (!campaign) return res.status(404).json({ message: "Campaign not found" });

      const eggsList = await storage.getEggsByCampaign(campaignId);
      const protocol = req.headers["x-forwarded-proto"] || "https";
      const host = req.headers["x-forwarded-host"] || req.headers.host;
      const startUrl = `${protocol}://${host}/`;

      let qrHtmlParts = "";

      // Start Here QR
      const startQr = await QRCode.toDataURL(startUrl, {
        width: 300, margin: 2, color: { dark: "#1a5c2e", light: "#ffffff" },
      });
      qrHtmlParts += `<div class="qr-card start">
        <h2>START HERE</h2>
        <img src="${startQr}" alt="Start QR" />
        <p class="url">${startUrl}</p>
      </div>`;

      for (const egg of eggsList) {
        const url = `${protocol}://${host}/scan/${egg.code}`;
        const qrData = await QRCode.toDataURL(url, {
          width: 300, margin: 2, color: { dark: "#1a5c2e", light: "#ffffff" },
        });
        qrHtmlParts += `<div class="qr-card">
          <h2>${egg.locationName}</h2>
          <p class="hint">${egg.locationHint}</p>
          <img src="${qrData}" alt="QR Code" />
          <p class="url">${url}</p>
          <p class="code">Code: ${egg.code}</p>
        </div>`;
      }

      const html = `<!DOCTYPE html>
<html><head><title>QR Codes - ${campaign.name}</title>
<style>
body{font-family:system-ui;padding:20px;background:#fafafa;}
h1{text-align:center;color:#1a5c2e;margin-bottom:30px;}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px;max-width:1000px;margin:0 auto;}
.qr-card{background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:20px;text-align:center;page-break-inside:avoid;}
.qr-card.start{border:2px solid #1a5c2e;}
.qr-card h2{color:#1a5c2e;font-size:18px;margin:0 0 8px;}
.qr-card .hint{color:#888;font-size:13px;margin:0 0 12px;}
.qr-card img{width:250px;height:250px;margin:0 auto;display:block;}
.qr-card .url{font-family:monospace;font-size:11px;color:#999;word-break:break-all;margin:8px 0 0;}
.qr-card .code{font-family:monospace;font-size:12px;color:#666;margin:4px 0 0;}
.print-btn{display:block;margin:0 auto 30px;padding:10px 30px;background:#1a5c2e;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;}
@media print{.print-btn{display:none;}.qr-card{break-inside:avoid;}}
</style></head>
<body>
<h1>${campaign.name} - QR Codes</h1>
<button class="print-btn" onclick="window.print()">Print All QR Codes</button>
<div class="grid">${qrHtmlParts}</div>
</body></html>`;

      res.setHeader("Content-Type", "text/html");
      res.send(html);
    } catch (err) {
      res.status(500).json({ message: "Failed to generate QR codes" });
    }
  });

  // Admin stats
  app.get("/api/admin/stats/:campaignId", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.campaignId);
      const totalParticipants = await storage.getParticipantCount(campaignId);
      const completedHunts = await storage.getCompletedCount(campaignId);
      const eggsList = await storage.getEggsByCampaign(campaignId);
      res.json({ totalParticipants, completedHunts, totalEggs: eggsList.length });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Admin participants
  app.get("/api/admin/participants/:campaignId", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.campaignId);
      const list = await storage.getParticipantsByCampaign(campaignId);
      res.json(list);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch participants" });
    }
  });

  return httpServer;
}
