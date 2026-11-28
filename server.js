import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_FOOTBALL_KEY;

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, configured: Boolean(API_KEY) });
});

app.get("/api/fixtures", async (req, res) => {
  if (!API_KEY) {
    return res.status(503).json({
      error: "API key is not configured on the server.",
      hint: "Set API_FOOTBALL_KEY as a server environment variable."
    });
  }

  const type = ["today", "tomorrow", "live"].includes(req.query.type)
    ? req.query.type : "today";

  const now = new Date();
  const date = new Date(now);
  if (type === "tomorrow") date.setDate(date.getDate() + 1);
  const dateString = date.toISOString().slice(0, 10);

  const endpoint = type === "live"
    ? "https://v3.football.api-sports.io/fixtures?live=all"
    : `https://v3.football.api-sports.io/fixtures?date=${dateString}`;

  try {
    const response = await fetch(endpoint, {
      headers: { "x-apisports-key": API_KEY }
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: "API provider error", details: data });
    res.json(data);
  } catch {
    res.status(502).json({ error: "Could not reach the football data provider." });
  }
});

app.listen(PORT, () => {
  console.log(`VAR server listening on port ${PORT}`);
});