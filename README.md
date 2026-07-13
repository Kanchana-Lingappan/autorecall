# 🔧 AutoRecall — NZ Mechanic Shop CRM & SMS Reminder System

> **Automate WOF & REGO reminders. Retain more customers. Grow your workshop.**

AutoRecall is a full-stack web application built for **New Zealand Automotive Repair & Mechanic Shops**. It tracks customer vehicles, monitors WOF (Warrant of Fitness) and REGO (Vehicle Registration) expiry dates, and automatically sends SMS reminders to customers — 15 days before their due dates.

---

## 📸 Screenshots

| Login | Dashboard |
|---|---|
| Clean gradient login page | 6-card stats overview with live data |

| Vehicles (Color-coded) | SMS Centre |
|---|---|
| Red = Overdue, Orange = Due soon | Customer selector + SMS history log |

---

## ✨ Features

- 🔐 **Secure Admin Login** — bcrypt password hashing, session-based auth
- 👥 **Customer Management** — Add, Edit, Delete, Search customers
- 🚗 **Vehicle Management** — Track WOF, REGO, last service dates per vehicle
- ⏰ **Automated SMS Reminders** — Daily cron at 8:00 AM NZ time, sends 15-day alerts
- 📱 **Manual SMS Reminders** — Trigger WOF/REGO reminder for any vehicle instantly
- 📣 **Bulk Promotional SMS** — Select customers, write message, send in one click
- 📋 **SMS History Log** — Full audit trail of every message sent (sent/failed/disabled)
- 📊 **Live Dashboard** — Stats: overdue, due soon, upcoming 30-day list
- 🎨 **Color-coded Vehicles** — Red = Overdue, Orange = Due within 15 days

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js |
| **Framework** | Express.js |
| **Templates** | EJS (Embedded JavaScript) |
| **Database** | PostgreSQL |
| **Auth** | express-session + bcryptjs |
| **SMS** | Twilio API |
| **Scheduler** | node-cron (8AM NZ daily) |
| **CSS** | Vanilla CSS |

---

## 📁 Project Structure

```
autorecall/
├── config/
│   └── db.js                  # PostgreSQL connection pool
├── controllers/
│   ├── authController.js      # Login, logout, register
│   ├── customerController.js  # Customer CRUD
│   ├── dashboardController.js # Dashboard stats & upcoming
│   ├── smsController.js       # Promotions & manual reminders
│   └── vehicleController.js   # Vehicle CRUD
├── middleware/
│   └── auth.js                # isAuthenticated, isGuest guards
├── models/
│   ├── customerModel.js       # Customer DB queries
│   ├── smsModel.js            # SMS log DB queries
│   └── vehicleModel.js        # Vehicle DB queries + stats
├── public/
│   └── css/style.css          # All styling
├── routes/
│   ├── auth.js                # /auth/*
│   ├── customers.js           # /customers/*
│   ├── dashboard.js           # /dashboard
│   ├── sms.js                 # /sms/*
│   └── vehicles.js            # /vehicles/*
├── services/
│   ├── schedulerService.js    # Daily cron job runner
│   └── smsService.js          # Twilio integration
├── views/
│   ├── auth/                  # login.ejs, register.ejs
│   ├── customers/             # index, add, edit, view
│   ├── partials/              # header, footer, alerts
│   ├── sms/                   # promotions.ejs
│   ├── vehicles/              # index, add, edit
│   ├── dashboard.ejs
│   ├── 404.ejs
│   └── error.ejs
├── .env.example               # Environment variable template
├── db-init.js                 # One-time DB initializer script
├── package.json
├── schema.sql                 # Full DB schema with indexes & triggers
├── server.js                  # App entry point
└── SETUP.md                   # Quick setup guide
```

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- [PostgreSQL](https://www.postgresql.org/) v14+
- [Twilio Account](https://www.twilio.com/) (free trial works)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/autorecall.git
cd autorecall
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment
```bash
# Copy the template
cp .env.example .env

# Edit .env with your values
notepad .env        # Windows
nano .env           # Mac/Linux
```

### 4. Create the database
```bash
# In psql or pgAdmin, create a database named 'autorecall'
createdb autorecall
```

### 5. Initialize the schema
```bash
node db-init.js
```

This creates all 4 tables, indexes, triggers, and the default admin account.

### 6. Start the server
```bash
# Production
npm start

# Development (auto-restart on changes)
npm run dev
```

### 7. Open the app
```
http://localhost:3000

Default Login:
  Email:    admin@mechshop.com
  Password: admin123
```

> ⚠️ **Change the default password immediately after first login!**

---

## 🗄️ Database Schema

```
USERS ──────────────────────────────
  id, name, email (unique), password, created_at

CUSTOMERS ──────────────────────────
  id, first_name, last_name, email, phone (+64 format)
  address, notes, created_at, updated_at

VEHICLES ───────────────────────────
  id, customer_id (FK), rego_plate (unique)
  make, model, year, color
  wof_due_date, rego_due_date, last_service
  notes, created_at, updated_at

SMS_LOGS ───────────────────────────
  id, customer_id (FK), vehicle_id (FK)
  phone_number, message, sms_type
  status (sent/failed/disabled), twilio_sid, sent_at
```

**Auto-triggers:** `updated_at` is automatically updated on every row change.

---

## ⚙️ Environment Variables

See `.env.example` for the full list. Key variables:

| Variable | Description |
|---|---|
| `DB_HOST` | PostgreSQL host (usually `localhost`) |
| `DB_NAME` | Database name (`autorecall`) |
| `DB_USER` | PostgreSQL username |
| `DB_PASSWORD` | PostgreSQL password |
| `SESSION_SECRET` | Long random string for session signing |
| `TWILIO_ACCOUNT_SID` | From Twilio Console |
| `TWILIO_AUTH_TOKEN` | From Twilio Console |
| `TWILIO_PHONE_NUMBER` | Your Twilio number (E.164 format) |
| `SHOP_NAME` | Displayed in UI and SMS messages |
| `PORT` | Server port (default: 3000) |

---

## 📱 SMS Workflows

### Automated (Daily Cron)
```
Every day at 8:00 AM NZ time:
  → Query DB: vehicles with WOF or REGO due in 15 days
  → For each vehicle: send SMS to customer's phone
  → Log result to sms_logs table
```

### Manual Reminder
```
Vehicles page → Click "📱 WOF" or "📱 REGO" button
  → Instantly sends reminder SMS for that vehicle
```

### Bulk Promotional
```
SMS page → Select customers → Type message → Send
  → Sends to all selected customers in one click
```

---

## 🔐 Security

- Passwords hashed with **bcrypt** (10 salt rounds)
- All SQL queries use **parameterized statements** (no SQL injection)
- Session-based auth with **8-hour timeout**
- All routes protected by `isAuthenticated` middleware
- `.env` excluded from git (never committed)

---

## 📦 Dependencies

```json
{
  "bcryptjs":        "^2.4.3",   // Password hashing
  "connect-flash":   "^0.1.1",   // Flash messages
  "dotenv":          "^16.3.1",  // Environment variables
  "ejs":             "^3.1.9",   // Templating engine
  "express":         "^4.18.2",  // Web framework
  "express-session": "^1.17.3",  // Session management
  "method-override": "^3.0.0",   // PUT/DELETE from HTML forms
  "node-cron":       "^3.0.3",   // Cron scheduler
  "pg":              "^8.11.3",  // PostgreSQL client
  "twilio":          "^4.19.3"   // SMS API
}
```

---

## 🧪 Testing the SMS (Without Real Twilio)

Leave `TWILIO_ACCOUNT_SID` blank or set to `your_twilio_account_sid` in `.env` — the app will run in **"SMS Disabled"** mode and print messages to the console instead of sending real SMS.

---

## 📝 License

MIT License — Free to use and modify.

---

## 👤 Author

Built for NZ Mechanic Shops.  
Maintained by the AutoRecall team.
