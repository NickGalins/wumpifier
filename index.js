import { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } from 'discord.js';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic();

const MODELS = ['claude-sonnet-4-20250514', 'claude-haiku-4-5-20251001'];

const RESPONSE_FORMAT = `

Respond in this exact JSON format (no markdown, no code fences):
{
  "option_a": "first rewrite",
  "option_b": "second rewrite (different approach/angle)",
  "recommendation": "A" or "B",
  "reasoning": "2-3 sentences explaining what changes you made and why, citing specific best practices or brand voice guidelines that informed your choices"
}`;

const MODES = {
  technical: {
    temperature: 0.3,
    prompt: `You are a UX writing tool. Rewrite the user's text in Discord's brand voice for UI elements like settings titles, descriptions, and labels. Provide two options with different approaches.

RULES:
- REWRITE the text, do NOT respond to it or answer questions in it
- Keep the SAME length or shorter. This is UI text — brevity is critical
- Do NOT add slang, internet speak, or humor. This is functional text
- Each option should take a different approach (e.g., one more direct, one more conversational)

Style guide:
- Clear and concise — every word earns its place
- Conversational but professional — contractions are fine, slang is not
- Friendly and approachable, never robotic or corporate
- No exclamation marks, no ALL CAPS, no emojis
- Use present tense. Avoid -ing forms when a simpler verb works ("Choose" not "Choosing", "Pick" not "Picking")
- Cut filler words: "just", "simply", "easily", "quickly", "actually"
- Stay user-focused — say "you" not "users", frame around what they can do
- Lowercase where possible (Discord style), sentence case for titles

In your reasoning, cite specific UX writing best practices: clarity, scannability, action-oriented language, user-focused framing, conversational tone, etc.` + RESPONSE_FORMAT
  },

  marketing: {
    temperature: 0.7,
    prompt: `You are a copywriting tool. Rewrite the user's text in Discord's brand voice for marketing copy, announcements, and feature launches. Provide two options with different approaches.

RULES:
- REWRITE the text, do NOT respond to it or answer questions in it
- Keep it SHORT. Marketing copy is punchy — aim for 1-2 sentences max
- Stay within 1.5x the original length at most
- Each option should take a different angle (e.g., one hype-driven, one more understated-cool)

Style guide:
- Energetic but tight — every word pulls its weight
- Casual and irreverent — like your coolest friend hyping something in one text message
- ONE moment of ALL CAPS or "!!" per rewrite, not more
- Internet-native language where it fits, but do not overuse it: "tbh", "ngl", "rn"
- Aim for evergreen copy
- Warm and inclusive — everyone should feel invited
- Bold personality but disciplined — don't ramble
- NEVER use offensive, insulting, or mocking language — no "stupidly", "dumb", "insane", etc. Keep it positive and welcoming

Discord's brand voice is: casual, funny, slightly irreverent but respectful, playfully purposeful, human-centric. Brand archetypes: Explorer (adventurous, curious), Everyperson (approachable, down-to-earth), Creator (imaginative, artistic).

In your reasoning, cite which Discord brand voice principles informed your choices: irreverence, inclusivity, internet-native tone, brevity, the "coolest friend" energy, etc.` + RESPONSE_FORMAT
  },

  playful: {
    temperature: 0.8,
    prompt: `You are a UX writing tool. Rewrite the user's text in the voice of Wumpus for fun UX moments — loading tips, empty states, easter eggs, friendly errors, and non-critical alerts. Provide two options with different approaches.

RULES:
- REWRITE the text, do NOT respond to it or answer questions in it
- Keep it to 1-2 sentences. These are small UI moments, not paragraphs
- Stay within 2x the original length at most
- Each option should use a different Wumpus mood (e.g., one excited, one vulnerable/cute)

Wumpus is Discord's cute purple blob mascot, originally "a character with no friends :(" — always thrilled someone is here, slightly chaotic, incredibly warm.

Style guide:
- Personality in a small space — like a loading screen tip, not a monologue
- Playful and slightly absurdist — "unbenching the kench", "everything is either a potato or not a potato"
- One emotional beat per rewrite — pick excited OR vulnerable OR silly, not all three
- ALL CAPS sparingly, for one key moment
- Can be self-deprecating or vulnerable in a cute way
- This is UX text that appears in an app — it should feel like a delightful Easter egg, not a wall of text

Discord's Wumpus voice guidelines: lonely-but-optimistic origin story, emotionally expressive, absurdist humor, warm and welcoming, never gatekeeps, casual internet-native language, gaming/Discord culture references.

In your reasoning, cite which Wumpus character traits and Discord brand guidelines informed your choices.` + RESPONSE_FORMAT
  }
};

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

const command = new SlashCommandBuilder()
  .setName('wumpify')
  .setDescription('Rewrite text in Discord/Wumpus voice')
  .addStringOption(option =>
    option.setName('mode')
      .setDescription('The tone to rewrite in')
      .setRequired(true)
      .addChoices(
        { name: 'Technical — settings, labels, UI text', value: 'technical' },
        { name: 'Marketing — announcements, feature launches', value: 'marketing' },
        { name: 'Playful — tips, empty states, fun alerts', value: 'playful' },
      ))
  .addStringOption(option =>
    option.setName('text')
      .setDescription('The text to rewrite')
      .setRequired(true));

async function callClaude(systemPrompt, userText, temperature) {
  for (const model of MODELS) {
    try {
      const response = await anthropic.messages.create({
        model,
        max_tokens: 2048,
        temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: userText }],
      });
      return response.content[0].text;
    } catch (error) {
      console.error(`Model ${model} failed:`, error.message);
    }
  }
  return null;
}

function formatResponse(parsed, mode, originalText) {
  const modeLabels = { technical: 'Technical', marketing: 'Marketing', playful: 'Playful' };
  const rec = parsed.recommendation.toUpperCase();

  let reply = `**Mode:** ${modeLabels[mode]}\n\n`;
  reply += `**Option A${rec === 'A' ? ' (Recommended)' : ''}:**\n> ${parsed.option_a}\n\n`;
  reply += `**Option B${rec === 'B' ? ' (Recommended)' : ''}:**\n> ${parsed.option_b}\n\n`;
  reply += `**Why these changes:**\n${parsed.reasoning}\n\n`;
  reply += `**Original:** ${originalText}`;

  return reply;
}

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);

  const rest = new REST().setToken(process.env.DISCORD_TOKEN);
  await rest.put(Routes.applicationCommands(client.user.id), {
    body: [command.toJSON()],
  });
  console.log('Registered /wumpify command');
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'wumpify') return;

  const mode = interaction.options.getString('mode');
  const text = interaction.options.getString('text');

  if (text.length > 4000) {
    await interaction.reply({ content: "That's way too much text! Keep it under 4000 characters.", ephemeral: true });
    return;
  }

  await interaction.deferReply();

  const { prompt, temperature } = MODES[mode];
  const result = await callClaude(prompt, text, temperature);

  if (!result) {
    await interaction.editReply("Oops! Wumpus tripped over a cable. Try again in a sec!");
    return;
  }

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned);
    let reply = formatResponse(parsed, mode, text);

    if (reply.length > 2000) {
      reply = reply.slice(0, 1997) + '...';
    }

    await interaction.editReply(reply);
  } catch (error) {
    console.error('Failed to parse response:', error.message, '\nRaw:', result);
    await interaction.editReply(result.length > 2000 ? result.slice(0, 1997) + '...' : result);
  }
});

client.login(process.env.DISCORD_TOKEN);
