import { Router } from "express";
import mongoose from "mongoose";
import { checkAiHealth } from "../services/aiClient.js";

const router = Router();

router.get("/", async (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  const aiHealth = await checkAiHealth();

  res.json({
    status: "ok",
    service: "ats-backend",
    database: dbReady ? "connected" : "disconnected",
    aiService: aiHealth,
    timestamp: new Date().toISOString(),
  });
});

export default router;
