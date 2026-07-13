# AutoRecall – Workshop Management System

A full-stack Python/Flask + PostgreSQL web app for managing vehicle WoF, Rego, and service reminders at a mechanic workshop.

---

## 📁 Project Structure

```
autorecall/
├── app.py              # Main Flask application
├── schema.sql          # PostgreSQL database schema + demo data
├── requirements.txt    # Python dependencies
├── .env                # Environment variables (DB credentials, secret key)
└── templates/
    ├── base.html       # Shared layout with sidebar
    ├── login.html      # Login page
    ├── register.html   # Register new workshop
    ├── dashboard.html  # Main dashboard with stats
    ├── vehicles.html   # Vehicle list with search
    ├── add_vehicle.html
    ├── edit_vehicle.html
    ├── vehicle_detail.html  # Vehicle + reminders + service history
    ├── reminders.html  # All reminders view
    └── settings.html   # Workshop settings
```

---

## 🚀 Setup Steps

### 1. Install PostgreSQL
- **macOS**: `brew install postgresql` then `brew services start postgresql`
- **Ubuntu/Debian**: `sudo apt install postgresql postgresql-contrib`
- **Windows**: Download from https://www.postgresql.org/download/windows/

### 2. Create the database
```bash
psql -U postgres
```
Inside psql:
```sql
CREATE DATABASE autorecall;
\q
```

### 3. Run the schema (creates tables + inserts demo data)
```bash
psql -U postgres -d autorecall -f schema.sql
```

### 4. Configure environment variables
Edit the `.env` file:
```
SECRET_KEY=your-long-random-secret-string
DB_HOST=localhost
DB_PORT=5432
DB_NAME=autorecall
DB_USER=postgres
DB_PASSWORD=your_postgres_password
```

### 5. Install Python dependencies
```bash
# Make sure Python 3.9+ is installed
python -m venv venv

# Activate virtual environment
source venv/bin/activate        # macOS/Linux
venv\Scripts\activate           # Windows

pip install -r requirements.txt
```

### 6. Run the app
```bash
python app.py
```

Open in browser: **http://localhost:5000**

---

## 🔐 Demo Login

| Field          | Value               |
|----------------|---------------------|
| Workshop Name  | Mike's Auto Centre  |
| Password       | demo123             |

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Login / Register** | Each workshop has its own account and data |
| **Dashboard** | Stats (total, overdue, due this week/month) + upcoming reminders table |
| **Vehicle Management** | Add, edit, delete vehicles with full customer info |
| **Reminders** | WoF, Rego, Service – track due dates with overdue/due-soon badges |
| **Service History** | Log each service visit with date, type, cost, mileage |
| **Settings** | Update workshop details and password |
| **Search** | Search vehicles by name, plate, make, model |
| **Filter** | Filter reminders by type (WoF / Rego / Service) |

---

## 🗄️ Database Tables

| Table | Purpose |
|-------|---------|
| `workshops` | One row per workshop account |
| `vehicles` | Customer vehicles, linked to a workshop |
| `reminders` | WoF/Rego/Service due dates per vehicle |
| `service_history` | Log of completed service visits |

---

## 🔧 Customisation Tips

- **SMS/Email reminders**: Add Twilio (SMS) or SendGrid (email) to the `send_reminder` route.
- **Production deployment**: Use Gunicorn + Nginx, set `DEBUG=False`, use a proper `SECRET_KEY`.
- **HTTPS**: Use Let's Encrypt with Certbot.
