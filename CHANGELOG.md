# Changelog — AutoRecall

All notable changes to this project are documented here.

---

## [1.0.0] — 2026-06-21 — Initial Release 🚀

### Added
- **Authentication System**
  - Secure login with bcrypt password hashing
  - Session-based auth with 8-hour timeout
  - Register new admin accounts
  - isAuthenticated & isGuest middleware guards

- **Customer Management**
  - Add / Edit / Delete customers
  - View customer profile with linked vehicles
  - Search by name, phone, or email
  - NZ phone number format support (+64)

- **Vehicle Management**
  - Add / Edit / Delete vehicles (linked to customers)
  - Track WOF due date, REGO due date, last service date
  - Unique rego plate enforcement (DB constraint)
  - Color-coded rows: 🔴 Overdue | 🟠 Due within 15 days | ⚪ Normal

- **Automated SMS Reminders (Cron)**
  - Daily job at 8:00 AM Pacific/Auckland (NZ time)
  - Sends WOF reminder 15 days before due date
  - Sends REGO reminder 15 days before expiry
  - Full logging to `sms_logs` table

- **Manual SMS Reminders**
  - Send WOF or REGO reminder for any vehicle instantly
  - Available from Vehicles page and Dashboard

- **Bulk Promotional SMS**
  - Select any/all customers
  - Write custom message (160 char limit)
  - Quick message templates (Service Due, Special Offer, Winter Check)
  - Character counter

- **SMS History Log**
  - Full audit trail of every SMS sent
  - Shows: date, recipient, type, status (sent/failed/disabled)
  - Twilio SID stored for tracking

- **Dashboard**
  - Total Customers count
  - Total Vehicles count
  - WOF Due in 30 days count
  - REGO Due in 30 days count
  - WOF Overdue count
  - REGO Overdue count
  - Upcoming vehicles table (next 30 days)
  - Recent SMS sent (last 5)

- **Database**
  - 4-table PostgreSQL schema
  - Indexes on date columns for performance
  - Auto-update `updated_at` trigger
  - Default admin seeded in schema

- **UI / UX**
  - Clean responsive layout
  - Flash messages (success/error)
  - 404 and error pages
  - Active navigation link highlighting
  - Footer with copyright year (auto-updated)

---

## Upcoming / Planned Features

- [ ] Password change for logged-in admin
- [ ] SMS preview before sending
- [ ] Export customers to CSV
- [ ] Multi-shop (multi-tenant) support
- [ ] Dark mode toggle
