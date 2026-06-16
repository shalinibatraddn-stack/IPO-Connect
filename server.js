import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";
const MAX_TOKENS = Number(process.env.MAX_TOKENS || 2048);
const RATE_MAX = Number(process.env.RATE_LIMIT_PER_MIN || 12);
const PORT = process.env.PORT || 3000;

if (!API_KEY) {
  console.error("\n  Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add it.\n");
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: "30mb" }));

// Per-IP rate limit — the main spend guard for an open (no-password) app.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => t > now - 60000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > RATE_MAX;
}

app.post("/api/claude", async (req, res) => {
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "?").toString();
  if (rateLimited(ip)) {
    return res.status(429).json({ error: "Too many requests — give it a moment and retry." });
  }
  try {
    const { messages, useWebSearch } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "A non-empty messages array is required." });
    }
    const body = { model: MODEL, max_tokens: MAX_TOKENS, messages };
    if (useWebSearch) body.tools = [{ type: "web_search_20250305", name: "web_search" }];

    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      const msg = (data && data.error && data.error.message) || "Anthropic API error";
      return res.status(upstream.status).json({ error: msg });
    }
    res.json(data);
  } catch (err) {
    console.error("Proxy error:", err);
    res.status(500).json({ error: "Proxy failure — check the server logs." });
  }
});

app.get("/healthz", (_req, res) => res.json({ ok: true, model: MODEL }));

app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
  console.log(`\n  Board Connect (open) → http://localhost:${PORT}`);
  console.log(`  Model: ${MODEL}  ·  rate limit: ${RATE_MAX}/min/IP`);
  console.log(`  No password gate — set a spend cap in the Anthropic console.\n`);
});
