# DC_BOT

Discord bot starter for tournament result submissions using `discord.js` v14 and Supabase.

## Features in this step

- `/submit` slash command
- Screenshot attachment upload via command option
- Modal for team name, kills, and position
- Validation for numeric kills and position `1-25`
- Supabase save with `verified: false`
- `/test` command for quick bot health check
- OCR-ready structure for the next step
- Step 2 prompt/spec included in `STEP2_OCR_PROMPT.md`

## Project structure

```text
DC_BOT/
├── commands/
│   ├── submit.js
│   └── test.js
├── events/
│   ├── interactionCreate.js
│   └── ready.js
├── services/
│   ├── db.js
│   ├── ocr.js
│   ├── submissionSessions.js
│   └── verification.js
├── STEP2_OCR_PROMPT.md
├── supabase/
│   └── schema.sql
├── .env.example
├── .gitignore
├── index.js
├── package.json
└── README.md
```

## Environment variables

Copy `.env.example` to `.env` and fill:

```env
DISCORD_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_application_id
DISCORD_GUILD_ID=your_test_server_id
SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_service_role_or_secure_server_key
```

## Supabase table

Run [supabase/schema.sql](/Users/shreyashgautam/DC_BOT/supabase/schema.sql) in the Supabase SQL editor.

## Install and run

```bash
npm install
npm run dev
```

## Flow

1. User runs `/submit` and attaches a screenshot.
2. Bot opens a modal for team name, kills, and position.
3. Bot validates values and stores the screenshot URL plus form data in Supabase.
4. Bot replies: `Submission received. Verification pending.`

## Next OCR step suggestion

OCR starter files already exist:

- [services/ocr.js](/Users/shreyashgautam/DC_BOT/services/ocr.js)
- [services/verification.js](/Users/shreyashgautam/DC_BOT/services/verification.js)
- [STEP2_OCR_PROMPT.md](/Users/shreyashgautam/DC_BOT/STEP2_OCR_PROMPT.md)
