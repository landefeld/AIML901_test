# Wisco Wagon buy bot

Watches a Slack channel for someone selling / giving up a **Wisco Wagon** spot and
offers to buy it on your behalf.

## How it works

1. Listens (via Socket Mode) to every new message in one channel.
2. A cheap keyword filter drops anything that doesn't mention the event plus a sell word.
3. Survivors go to Claude (Haiku), which decides if it's *actually* someone selling a
   spot, not asking to buy, not a joke, not a different event.
4. On a confident match it either:
   - **Approval mode (default):** DMs you the message with a *Send the offer* button.
     One tap sends `Hey! I'll buy your Wisco Wagon spot, just lmk your venmo` to the seller.
   - **Auto mode (`AUTO_SEND=true`):** DMs the seller immediately and tells you it did.

Each seller is acted on only once per run.

## Why approval mode is the default

Auto-DMing a stranger commits you to a purchase based on a bot's read of a message, and
matching misfires (someone *asking* to buy, a joke, a bot). Approval mode keeps a human
eye on it and is still two taps. Flip `AUTO_SEND=true` once you trust it.

## Setup

### 1. Create a Slack app
- https://api.slack.com/apps -> Create New App -> From scratch, pick your workspace.
- **Socket Mode:** enable it. Generate an app-level token with scope `connections:write`.
  That's `SLACK_APP_TOKEN` (`xapp-...`).
- **OAuth & Permissions -> Bot Token Scopes:** add
  - `channels:history` (reading a public channel); use `groups:history` if the channel is private
  - `chat:write` (sending messages/DMs)
  - `im:write` (opening a DM with a seller)
  - `users:read` (optional, nicer logging)
- **Event Subscriptions:** enable, and under *Subscribe to bot events* add
  `message.channels` (and `message.groups` if private).
- Install the app to the workspace, copy the Bot User OAuth Token (`xoxb-...`) into
  `SLACK_BOT_TOKEN`.
- Copy the Signing Secret into `SLACK_SIGNING_SECRET`.

### 2. Invite the bot to the channel
In the Wisco Wagon channel: `/invite @yourbot`. It can't read a channel it isn't in.

### 3. Find the IDs
- `WISCO_CHANNEL_ID`: open the channel -> click its name -> the ID (`C...`) is at the
  bottom of the popover. From the thread it looks like `C2XNQ11PA`.
- `OWNER_USER_ID`: your profile -> ... menu -> Copy member ID (`U...`).

### 4. Configure and run
    cp .env.example .env     # fill in the values
    npm install
    npm start

Keep it running on any always-on host. Socket Mode needs no public URL or inbound ports,
so a small VPS, Fly.io, or Railway box works; your laptop works only while it's awake.

## Config

| var | required | meaning |
|---|---|---|
| SLACK_BOT_TOKEN | yes | `xoxb-...` bot token |
| SLACK_APP_TOKEN | yes | `xapp-...` app token (Socket Mode) |
| ANTHROPIC_API_KEY | yes | classifier |
| WISCO_CHANNEL_ID | yes | channel to watch |
| OWNER_USER_ID | yes | you (gets approval DMs / status) |
| SLACK_SIGNING_SECRET | no | set it if you have it |
| EVENT_NAME | no | default `Wisco Wagon` |
| OFFER_TEXT | no | the message sent to the seller |
| AUTO_SEND | no | `true` to skip approval |

## Limits

- State is in-memory: restart and it may re-offer a seller it already handled.
- It only watches while the process is running; it does not backfill messages posted
  while it was down.
