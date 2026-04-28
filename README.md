<div align="center">

# ⚡ RVNC PT MAKER DC\_BOT

**Production-grade Discord bot for BGMI tournament result submissions**

[![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.js.org)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

*Built for esports organizers who mean business — OCR verification, leaderboard generation, and mod controls. All in one bot.*

</div>

---

## 📖 Table of Contents

- [Features](#-features)
- [Slash Commands](#-slash-commands)
- [Project Structure](#-project-structure)
- [Setup & Installation](#-setup--installation)
- [Environment Variables](#-environment-variables)
- [Database Schema](#-database-schema)
- [Submission Flow](#-submission-flow)
- [OCR Verification](#-ocr-verification)
- [BGMI Scoring System](#-bgmi-scoring-system)
- [Pro Tips](#-pro-tips)

---

## ✨ Features

| Feature | Details |
|---|---|
| 🎮 `/submit` command | Screenshot attachment + modal for team data |
| 🔍 OCR Verification | Auto-reads kills from screenshots via `tesseract.js` |
| 🖼️ Image Preprocessing | Grayscale, contrast boost, crop via `sharp` |
| 🧠 Smart Regex Detection | Handles `Finishes 6`, `6 Finishes`, `Finishes: 6` |
| 🗄️ Supabase Integration | Stores all submissions with verified/unverified state |
| 🏆 `/leaderboard` | BGMI points table with **Publish PT** button |
| 🛡️ `/manualverify` | Mod override for failed OCR submissions |
| 🔢 Input Validation | Kills (number) · Position (1–25) |
| 📊 Group Filtering | Multi-group tournament support |
| 🩺 `/test` | Bot + DB health check |

---

## 🤖 Slash Commands

### `/submit` — User
Opens a modal with the following fields:

- **Team Name** — text input
- **Group Number** — text input
- **Kills** — number input
- **Position** — number (1–25)
- **Screenshot** — attachment option

Bot saves submission → runs OCR → updates verification status automatically.

---

### `/leaderboard` — Moderator
```
/leaderboard group_number:<number>
```
Preview the points table for a group. Only verified submissions are counted. Hit the **Publish PT** button to broadcast the leaderboard in the channel.

---

### `/manualverify` — Moderator
```
/manualverify team_name:<name> group_number:<number> verified:<true|false>
```
Manually approve or reject the latest matching submission. Use when OCR fails or screenshot is unreadable.

---

### `/test` — User
Quick health check. Confirms bot is alive and Supabase connection is active.

---

## 📁 Project Structure

```
DC_BOT/
├── commands/
│   ├── submit.js           # /submit command + modal handler
│   ├── leaderboard.js      # /leaderboard + Publish PT button
│   ├── manualverify.js     # /manualverify mod command
│   └── test.js             # /test health check
│
├── events/
│   ├── interactionCreate.js
│   └── ready.js
│
├── services/
│   ├── db.js               # Supabase client + all DB queries
│   ├── ocr.js              # tesseract.js OCR engine
│   ├── imageProcessor.js   # sharp image preprocessing
│   ├── verification.js     # OCR result → DB verified update
│   ├── leaderboard.js      # scoring + aggregation + sorting logic
│   └── submissionSessions.js
│
├── utils/
│   └── regex.js            # kill detection regex patterns
│
├── supabase/
│   └── schema.sql          # run in Supabase SQL editor
│
├── index.js                # entry point — bot init + command registration
├── .env.example
├── .gitignore
├── package.json
├── STEP2_OCR_PROMPT.md
└── README.md
```

---

## 🚀 Setup & Installation

### 1. Clone the repo

```bash
git clone https://github.com/yourname/DC_BOT.git
cd DC_BOT
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Fill in your values — see Environment Variables section below
```

### 4. Setup Supabase

Run the contents of `supabase/schema.sql` in your **Supabase SQL editor**.

### 5. Start the bot

```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and fill in all values:

```env
DISCORD_TOKEN=         # Bot token from Discord Developer Portal
DISCORD_CLIENT_ID=     # Application ID of your Discord bot
DISCORD_GUILD_ID=      # Your test server ID (for slash command registration)
SUPABASE_URL=          # Your Supabase project URL
SUPABASE_KEY=          # Service role key from Supabase (keep this secret!)
```

> ⚠️ **Never commit your `.env` file.** It is already in `.gitignore`.

---

## 🗄️ Database Schema

```sql
-- supabase/schema.sql

CREATE TABLE submissions (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id     TEXT NOT NULL,
  team_name    TEXT NOT NULL,
  kills        INTEGER NOT NULL,
  position     INTEGER NOT NULL CHECK (position BETWEEN 1 AND 25),
  image_url    TEXT,
  verified     BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🔄 Submission Flow

```
User runs /submit + attaches screenshot
          │
          ▼
Bot opens Discord modal
(team name, group number, kills, position)
          │
          ▼
Validate inputs
(kills = number, position 1–25)
          │
          ▼
Save to Supabase → verified: false
          │
          ▼
Preprocess image (sharp)
→ grayscale → contrast → crop scoreboard → resize
          │
          ▼
Run OCR (tesseract.js)
→ extract kill count via regex
          │
       ┌──┴──┐
     Match?  No Match / OCR Fail
       │           │
       ▼           ▼
verified: true   verified: false
✅ "Submission    ❌ "Please contact
   verified!"        a moderator"
                      │
                      ▼
              Mod runs /manualverify
              → manually approve/reject
```

---

## 🔍 OCR Verification

The bot uses `tesseract.js` for OCR and `sharp` for image preprocessing.

### Image Preprocessing (`services/imageProcessor.js`)

```js
// Pipeline applied before OCR
sharp(imageBuffer)
  .grayscale()
  .normalise()                        // auto contrast
  .extract({ top, left, width, height })  // crop to scoreboard
  .resize({ width: 1280 })
  .toBuffer()
```

### Kill Detection Regex (`utils/regex.js`)

```js
const KILL_PATTERNS = [
  /finishes\s*[:\-]?\s*(\d+)/i,   // "Finishes 6" / "Finishes: 6"
  /(\d+)\s*finishes/i,             // "6 Finishes"
];

// Tesseract char whitelist for accuracy
const OCR_OPTIONS = {
  tessedit_char_whitelist: "0123456789Finishes ",
};
```

### Verification Logic (`services/verification.js`)

```js
if (ocrKills === userKills) {
  await db.updateVerified(submissionId, true);
  // → "✅ Submission verified successfully!"
} else {
  await db.updateVerified(submissionId, false);
  // → "❌ Mismatch — OCR detected X kills. Contact a mod."
}
```

---

## 🏆 BGMI Scoring System

Points are calculated per submission and aggregated across all verified matches for each team.

### Position Points

| Position | Points |
|:---:|:---:|
| 🥇 1st | 15 |
| 🥈 2nd | 12 |
| 🥉 3rd | 10 |
| 4th | 8 |
| 5th | 6 |
| 6th | 4 |
| 7th | 2 |
| 8th | 1 |
| 9th+ | 0 |

### Formula

```
total_points = position_points + kills
```

### Aggregation & Sorting

```
1. Filter: only verified submissions
2. Group by: team_name
3. Sum: total_points and kills across all matches
4. Sort: total_points DESC → kills DESC (tiebreaker)
```

### Leaderboard Output Example

```
🏆 GROUP A — POINTS TABLE

#1  TeamAlpha    —  52 pts  (24 kills)
#2  TeamBravo    —  47 pts  (21 kills)
#3  TeamCharlie  —  39 pts  (18 kills)
#4  TeamDelta    —  31 pts  (14 kills)
```

---

## 💡 Pro Tips

### 🔥 OCR Accuracy Boost

Crop only the **scoreboard area** before running OCR — ignore the background entirely. Use `sharp.extract()` with the known scoreboard bounds for your screenshot resolution. Combined with the char whitelist, this can push accuracy to ~85%.

```js
// Example crop for 1080p BGMI screenshots
.extract({ left: 800, top: 400, width: 500, height: 300 })
```

---

### 🔒 Anti-Cheat

Block duplicate submissions for the same team in the same match:

```js
// Before saving, check:
const existing = await db.findSubmission(team_name, match_number, group_id);
if (existing) return "❌ Duplicate submission blocked.";
```

Add a `match_number` field to the modal and the schema.

---

### ⚡ Future Upgrade — Google Vision API

Replace `tesseract.js` with **Google Cloud Vision API** for dramatically better accuracy (~90%+) and the ability to auto-detect team names and positions directly from the screenshot — no user input needed.

```js
// Drop-in replacement in services/ocr.js
const vision = require('@google-cloud/vision');
const client = new vision.ImageAnnotatorClient();
const [result] = await client.textDetection(imageBuffer);
```

---

<div align="center">

built with ❤️ for esports &nbsp;·&nbsp; discord.js v14 &nbsp;·&nbsp; supabase &nbsp;·&nbsp; tesseract.js

</div>