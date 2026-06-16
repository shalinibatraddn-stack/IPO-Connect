# Board Connect — open deploy (your key, no password)

The app runs on **your** Anthropic key with **no login and no key entry** for users. Anyone who opens
the URL can use it.

> ⚠️ Because there's no gate, anyone with the link can spend your API credit. Protect yourself with a
> **monthly spend cap in the Anthropic console** (Settings → Limits / Billing). That's the real safety
> net. A per-IP rate limit is built in as a second layer, and using Haiku lowers per-run cost.

```
board-connect-open/
├── server.js          Proxy + per-IP rate limit (no password)
├── package.json
├── .env.example       Copy to .env: add your key
└── public/
    └── index.html     The app
```

## Run locally

Node 18+.

```bash
npm install
cp .env.example .env      # add ANTHROPIC_API_KEY
npm start
```

Open http://localhost:3000.

## Deploy online (Render — free, no card)

1. Put these files in a GitHub repo (browser upload is fine).
2. render.com → New + → Web Service → connect the repo.
3. Settings: Region nearest you, Branch `main`, Build `npm install`, Start `npm start`, Instance **Free**.
4. Environment Variables → add `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`, `MAX_TOKENS`,
   `RATE_LIMIT_PER_MIN`). No password variable needed.
5. Create Web Service → wait for the build → open the URL.

## Spend protection checklist (do this for an open app)

- [ ] Set a **monthly usage limit** in the Anthropic console.
- [ ] Consider `ANTHROPIC_MODEL=claude-haiku-4-5-20251001` to reduce cost per run.
- [ ] Keep `RATE_LIMIT_PER_MIN` low (12 or less).
- [ ] Share the URL only with people you intend to use it; don't post it publicly.

If you later want a gate without users entering keys, the password-gated build adds a single shared
password in front — same server-side key setup.
