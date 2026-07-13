# AutoRecall — Setup Guide

## Prerequisites
- Node.js v18+
- PostgreSQL v14+
- Twilio account (optional — app works without it in console-log mode)

---

## Step 1 — Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/autorecall.git
cd autorecall
npm install
```

---

## Step 2 — Configure Environment

```bash
cp .env.example .env
```

Open `.env` and fill in:

| Variable | Value |
|---|---|
| `DB_PASSWORD` | Your PostgreSQL password |
| `SESSION_SECRET` | Any long random string |
| `SHOP_NAME` | Your workshop name (shows in UI + SMS) |
| `TWILIO_ACCOUNT_SID` | From [twilio.com/console](https://console.twilio.com) |
| `TWILIO_AUTH_TOKEN` | From [twilio.com/console](https://console.twilio.com) |
| `TWILIO_PHONE_NUMBER` | Your Twilio number in E.164 format (e.g. `+6498000000`) |

> **SMS Disabled Mode:** Leave Twilio fields blank or set to `your_twilio_*` placeholder — app runs normally but prints SMS to console instead of sending.

---

## Step 3 — Create Database

In pgAdmin or psql:
```sql
CREATE DATABASE autorecall;
```

---

## Step 4 — Initialize Schema

```bash
node db-init.js
```

This creates all tables, indexes, triggers, and inserts the default admin.

---

## Step 5 — Start the App

```bash
# Normal start
npm start

# Development (hot reload)
npm run dev
```

---

## Step 6 — Login

Open: **http://localhost:3000**

```
Email:    admin@mechshop.com
Password: admin123
```

> ⚠️ Change the default password via Register page after first login.

---

## How the SMS Scheduler Works

The cron job runs automatically at **8:00 AM New Zealand Time** every day.
It checks for vehicles with WOF or REGO due in exactly **15 days** and sends SMS reminders.

No manual action needed — it runs as long as the server is running.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Database connection failed` | Check DB credentials in `.env`, ensure PostgreSQL is running |
| `Cannot find module 'pg'` | Run `npm install` |
| SMS not sending | Check Twilio credentials in `.env`, verify phone is E.164 format |
| `Port 3000 already in use` | Change `PORT=3001` in `.env` |
