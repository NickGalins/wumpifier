# Wumpsifier — Project Context

## Project Goal

A Discord bot (`/wumpify`) that rewrites text in Discord's brand voice using the Claude API. Built as a UX writing tool for Discord-style copy with three distinct modes. Intended for demo use — needs to be deployed and always-on.

## Architecture

Single-file Node.js bot (`index.js`) using discord.js and @anthropic-ai/sdk. No database, no framework, ES modules.

### Files
- `index.js` — All bot logic (slash command registration, Claude API calls, response formatting)
- `.env` — `DISCORD_TOKEN` and `ANTHROPIC_API_KEY` (gitignored)
- `.gitignore` — excludes node_modules/ and .env
- `package.json` — ES module, start script uses `--env-file=.env` for local dev
- `README.md` — Setup instructions

## The `/wumpify` Command

Slash command with two required options:
- **mode** (dropdown): `technical`, `marketing`, `playful`
- **text** (string): the text to rewrite

### Three Modes

Each mode has its own system prompt, temperature, and style constraints:

| Mode | Temperature | Purpose | Length constraint |
|------|-------------|---------|-------------------|
| Technical (0.3) | Settings, labels, UI text | Same length or shorter |
| Marketing (0.7) | Announcements, feature launches | 1.5x original max |
| Playful (0.8) | Loading tips, empty states, easter eggs | 2x original max |

### Response Format

Claude returns JSON with two options + reasoning. The bot formats it as:
```
**Mode:** Technical

**Option A (Recommended):**
> rewritten text

**Option B:**
> alternative rewrite

**Why these changes:**
Explanation citing best practices/brand guidelines

**Original:** the input text
```

## Design Decisions & Reasoning

### Why slash commands instead of DMs
- User requested three distinct modes — slash commands with a dropdown are cleaner than DM prefix parsing
- Slash commands work in server channels (visible to team during demo)
- Command name: `/wumpify` (user preference over `/wumpsify`)

### Why two options + reasoning
- User wanted the bot to explain WHY it made changes, citing best practices
- Two options give the user choice between different approaches (e.g., direct vs conversational, hype vs understated)
- Recommendation helps guide the user toward the better option

### Model fallback strategy
- Tries `claude-sonnet-4-20250514` first (better quality)
- Falls back to `claude-haiku-4-5-20251001` if Sonnet unavailable
- Loop-based fallback — no double responses on failure

### Temperature per mode
- Technical (0.3): Conservative, consistent, predictable
- Marketing (0.7): More creative, personality-forward
- Playful (0.8): Maximum creativity for Wumpus voice

### Prompt engineering lessons learned
- Early prompts caused the model to RESPOND to text instead of REWRITING it — fixed with explicit "REWRITE, do NOT respond" rules
- Without length constraints, marketing/playful outputs were way too long — added specific length caps per mode
- Technical mode was too playful — removed all humor/slang allowances, added present tense and filler word rules
- Marketing mode generated offensive words ("stupidly") — added explicit blocklist rule
- The model needs examples in the prompt to calibrate tone correctly

### Style guide details

**Technical:**
- Present tense, avoid -ing forms
- No filler words (just, simply, easily, quickly, actually)
- User-focused ("you" not "users")
- No exclamation marks, ALL CAPS, or emojis
- Conversational but professional

**Marketing:**
- Punchy, 1-2 sentences max
- One ALL CAPS or "!!" moment per rewrite
- Internet-native language (tbh, ngl, rn)
- No offensive/insulting language
- Discord brand archetypes: Explorer, Everyperson, Creator
- Your audience is made up of gamers and should appeal to them

**Playful (Wumpus voice):**
- 1-2 sentences — small UI moments
- One emotional beat per rewrite (excited OR vulnerable OR silly)
- Absurdist humor (potatoes, made-up words, "unbenching the kench")
- Wumpus lore: "originally a character with no friends :("
- Self-deprecating, warm, never gatekeeps
- Your audience is made up of gamers and should appeal to them

## Discord Developer Portal Setup

The bot requires:
1. A Discord application with a bot user
2. **Message Content Intent** enabled (Privileged Gateway Intents)
3. Bot invited with **`bot`** AND **`applications.commands`** scopes
4. Bot permission: **Send Messages**

## Next Steps

### Deploy to Railway (priority — needed for demo)
1. Init git repo, commit, push to GitHub
2. Railway: New Project → Deploy from GitHub
3. Set env vars in Railway dashboard (`DISCORD_TOKEN`, `ANTHROPIC_API_KEY`)
4. **Important:** Railway start script should be `node index.js` (not `--env-file=.env` — Railway injects env vars via platform). Either change the start script or add a separate `"production": "node index.js"` script.
5. Railway auto-detects Node.js, runs `npm start`

### Security reminder
- The bot token and API key were shared in chat during development — **reset the Discord bot token** in the Developer Portal and update `.env`
- Never commit `.env` to git

### Potential improvements (post-demo)
- Add a "regenerate" button (Discord message components)
- Guild-scoped command registration instead of global (faster propagation)
- Persist favorite rewrites
- Add more modes (e.g., "formal", "changelog")
