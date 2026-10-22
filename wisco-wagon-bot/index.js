'use strict';

const { App } = require('@slack/bolt');
const Anthropic = require('@anthropic-ai/sdk');

const {
  SLACK_BOT_TOKEN,
  SLACK_APP_TOKEN,
  SLACK_SIGNING_SECRET,
  ANTHROPIC_API_KEY,
  WISCO_CHANNEL_ID,
  OWNER_USER_ID,
} = process.env;

const AUTO_SEND = String(process.env.AUTO_SEND || '').toLowerCase() === 'true';
const EVENT_NAME = process.env.EVENT_NAME || 'Wisco Wagon';
const OFFER_TEXT =
  process.env.OFFER_TEXT ||
  `Hey! I'll buy your ${EVENT_NAME} spot, just lmk your venmo`;

for (const [key, val] of Object.entries({
  SLACK_BOT_TOKEN,
  SLACK_APP_TOKEN,
  ANTHROPIC_API_KEY,
  WISCO_CHANNEL_ID,
  OWNER_USER_ID,
})) {
  if (!val) {
    console.error(`Missing required env var: ${key}`);
    process.exit(1);
  }
}

const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

const app = new App({
  token: SLACK_BOT_TOKEN,
  appToken: SLACK_APP_TOKEN,
  signingSecret: SLACK_SIGNING_SECRET,
  socketMode: true,
});

// Sellers we've already acted on, so nobody gets pinged twice this run.
const handledSellers = new Set();

// Cheap keyword prefilter before we spend a Claude call.
const KEYWORD_RE = /wisco\s*wagon/i;
const SELL_HINT_RE =
  /\b(sell|selling|for sale|spot|ticket|tix|giving up|letting go|dropping|transfer)\b/i;

function looksRelevant(text) {
  if (!text) return false;
  return KEYWORD_RE.test(text) && SELL_HINT_RE.test(text);
}

// Ask Claude whether this is genuinely someone SELLING a spot.
async function classify(text) {
  const prompt = `You are screening messages in a Slack channel for a person who wants to BUY a ticket/spot to an event called "${EVENT_NAME}".

Decide whether the message below is someone OFFERING TO SELL / give up / transfer their own ${EVENT_NAME} spot (i.e. a spot I could buy).

It is NOT a match if the message is:
- someone asking to BUY a spot
- a general question or discussion
- a joke
- about a different event
- selling something other than a ${EVENT_NAME} spot

Message:
"""${text}"""

Respond with ONLY a JSON object: {"sell_offer": true|false, "confidence": 0-1, "reason": "short"}`;

  const resp = await anthropic.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 200,
    messages: [{ role: 'user', content: prompt }],
  });

  const raw = resp.content
    .map((b) => (b.type === 'text' ? b.text : ''))
    .join('');
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return { sell_offer: false, confidence: 0, reason: 'no json' };
  try {
    return JSON.parse(match[0]);
  } catch {
    return { sell_offer: false, confidence: 0, reason: 'bad json' };
  }
}

async function sendOfferToSeller(sellerId) {
  const dm = await app.client.conversations.open({ users: sellerId });
  await app.client.chat.postMessage({ channel: dm.channel.id, text: OFFER_TEXT });
}

function messageLink(channel, ts) {
  return `https://slack.com/archives/${channel}/p${ts.replace('.', '')}`;
}

app.message(async ({ message, client }) => {
  if (message.channel !== WISCO_CHANNEL_ID) return;
  if (message.subtype || message.bot_id) return;
  if (!message.user || message.user === OWNER_USER_ID) return;

  const text = message.text || '';
  if (!looksRelevant(text)) return;
  if (handledSellers.has(message.user)) return;

  const verdict = await classify(text);
  if (!verdict.sell_offer || (verdict.confidence ?? 0) < 0.6) {
    console.log(`Skipped (conf ${verdict.confidence}): ${verdict.reason}`);
    return;
  }

  handledSellers.add(message.user);
  const link = messageLink(message.channel, message.ts);

  if (AUTO_SEND) {
    await sendOfferToSeller(message.user);
    await client.chat.postMessage({
      channel: OWNER_USER_ID,
      text: `Auto-sent your ${EVENT_NAME} buy offer to <@${message.user}>.\n> ${text}\n${link}`,
    });
    console.log(`Auto-sent offer to ${message.user}`);
    return;
  }

  await client.chat.postMessage({
    channel: OWNER_USER_ID,
    text: `Possible ${EVENT_NAME} seller: <@${message.user}>`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Possible ${EVENT_NAME} seller:* <@${message.user}> (confidence ${(
            (verdict.confidence ?? 0) * 100
          ).toFixed(0)}%)\n>${text.replace(/\n/g, '\n>')}\n<${link}|view message>`,
        },
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            style: 'primary',
            text: { type: 'plain_text', text: 'Send the offer' },
            action_id: 'send_offer',
            value: message.user,
          },
          {
            type: 'button',
            text: { type: 'plain_text', text: 'Ignore' },
            action_id: 'ignore_offer',
            value: message.user,
          },
        ],
      },
    ],
  });
});

app.action('send_offer', async ({ ack, body, client, action }) => {
  await ack();
  const sellerId = action.value;
  await sendOfferToSeller(sellerId);
  await client.chat.update({
    channel: body.channel.id,
    ts: body.message.ts,
    text: `Sent your offer to <@${sellerId}>.`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `:white_check_mark: Sent your offer to <@${sellerId}>.`,
        },
      },
    ],
  });
});

app.action('ignore_offer', async ({ ack, body, client, action }) => {
  await ack();
  const sellerId = action.value;
  await client.chat.update({
    channel: body.channel.id,
    ts: body.message.ts,
    text: `Ignored <@${sellerId}>.`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `:no_entry_sign: Ignored <@${sellerId}>.`,
        },
      },
    ],
  });
});

(async () => {
  await app.start();
  console.log(
    `${EVENT_NAME} bot running. Mode: ${
      AUTO_SEND ? 'AUTO-SEND' : 'approval'
    }. Watching ${WISCO_CHANNEL_ID}.`
  );
})();
