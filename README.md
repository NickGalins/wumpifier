# Wumpsifier

A Discord bot that rewrites text in Discord's brand voice using the Claude API. Use `/wumpify` with three modes: Technical, Marketing, and Playful (Wumpus voice).

## Usage

Type `/wumpify` in any channel where the bot is present:
- **mode** — Choose Technical, Marketing, or Playful
- **text** — The text to rewrite

The bot returns two options with a recommendation and explains why it made the changes.

## Setup

### 1. Discord Developer Portal

1. Go to [Discord Developer Portal](https://discord.com/developers/applications) and create a new application
2. Go to **Bot** tab → copy the bot token
3. Enable **Message Content Intent** under Privileged Gateway Intents
4. Go to **OAuth2 → URL Generator** → select `bot` and `applications.commands` scopes → select `Send Messages` permission
5. Use the generated URL to invite the bot to your server

### 2. Environment Variables

Create a `.env` file:

```
DISCORD_TOKEN=your_discord_bot_token
ANTHROPIC_API_KEY=your_anthropic_api_key
```

### 3. Run

```bash
npm install
npm start
```

## Deployment (Railway)

1. Push to GitHub
2. Create a new project on [Railway](https://railway.app) from your repo
3. Set `DISCORD_TOKEN` and `ANTHROPIC_API_KEY` in Railway's environment variables
4. Railway will auto-detect Node.js and run `npm start`

**Note:** For Railway, change the start script to `node index.js` (Railway injects env vars via its platform, not `.env` files).
