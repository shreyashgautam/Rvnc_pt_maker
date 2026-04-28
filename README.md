# DC_BOT

Discord bot starter for tournament result submissions using `discord.js` v14 and Supabase.

## Features in this step

- `/submit` slash command
- `/manualverify` mod command
- `/leaderboard` command with Publish PT button
- Screenshot attachment upload via command option
- Modal for team name, group number, kills, and position
- Validation for numeric kills and position `1-25`
- Supabase save with OCR-backed `verified` updates
- `/test` command for quick bot health check
- OCR verification using `tesseract.js`
- Image preprocessing using `sharp`
- Smart regex-based kill detection for patterns like `Finishes 6` and `6 Finishes`
- Step 2 prompt/spec included in `STEP2_OCR_PROMPT.md`

## Project structure

```text
DC_BOT/
├── commands/
│   ├── manualverify.js
│   ├── leaderboard.js
│   ├── submit.js
│   └── test.js
├── events/
│   ├── interactionCreate.js
│   └── ready.js
├── services/
│   ├── db.js
│   ├── leaderboard.js
│   ├── imageProcessor.js
│   ├── ocr.js
│   ├── submissionSessions.js
│   └── verification.js
├── STEP2_OCR_PROMPT.md
├── supabase/
│   └── schema.sql
├── utils/
│   └── regex.js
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
2. Bot opens a modal for team name, group number, kills, and position.
3. Bot stores the submission in Supabase with `verified: false`.
4. Bot preprocesses the screenshot, runs OCR, and extracts kills using regex patterns.
5. Bot updates the submission with the final verification result.
6. If OCR fails or mismatches, bot asks the user to contact a moderator.
7. A moderator can run `/manualverify team_name:<name> group_number:<number> verified:true` to manually approve the latest matching submission.
8. Use `/leaderboard group_number:<number>` to preview the BGMI points table and publish it with the `Publish PT` button.

## Next OCR step suggestion

OCR starter files already exist:

- [services/ocr.js](/Users/shreyashgautam/DC_BOT/services/ocr.js)
- [services/verification.js](/Users/shreyashgautam/DC_BOT/services/verification.js)
- [STEP2_OCR_PROMPT.md](/Users/shreyashgautam/DC_BOT/STEP2_OCR_PROMPT.md)
