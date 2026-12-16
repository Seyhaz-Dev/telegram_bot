# BOOST KH Telegram Bot

Standalone Telegram order bot using Node.js + Telegraf. It does not use KOOMPI Cloud.

## Included
- Khmer `/start` welcome
- TikTok Views and Likes menu
- Package selection (prices are placeholders until you set your real prices)
- TikTok public video URL validation
- Order confirmation and local JSON order storage
- My Orders and Support
- Optional admin notification using `ADMIN_CHAT_ID`

## Requirements
- Node.js 20 or newer
- A bot token from [@BotFather](https://t.me/BotFather)

## Run on Ubuntu
```bash
unzip boost-kh-telegram-bot.zip
cd boost-kh-telegram-bot
npm install
cp .env.example .env
nano .env
npm start
```

In `.env`, set:
- `BOT_TOKEN`: token from BotFather (keep it private)
- `ADMIN_CHAT_ID`: your numeric Telegram user ID (optional)
- `SUPPORT_USERNAME`: your support account username without @
- `CURRENCY`: currency label, e.g. USD or KHR

## Important setup before accepting real orders
1. Replace the placeholder package prices in `src/bot.js`.
2. Change `SUPPORT_USERNAME` to your real support account.
3. Set your own `ADMIN_CHAT_ID`.
4. This starter only records orders and notifies the admin. It does **not** process payments or deliver views/likes automatically.
5. Do not ask customers for TikTok passwords or OTP codes. Only accept public TikTok URLs.
6. Use payment methods that comply with Telegram's rules for digital services sold inside Telegram. Do not collect payment credentials in chat.

## Keep it running
For a first test, leave the terminal open while `npm start` is running. For 24/7 hosting, deploy to a server with a process manager such as PM2 after testing.
