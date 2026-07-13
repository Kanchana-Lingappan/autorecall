-- AutoRecall Workshop Management System
-- Run this file once to set up the database:
--   psql -U postgres -d autorecall -f schema.sql

-- ─── Workshops ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS workshops (
    id           SERIAL PRIMARY KEY,
    name         VARCHAR(150) UNIQUE NOT NULL,
    owner_name   VARCHAR(150),
    phone        VARCHAR(30),
    address      TEXT,
    password     VARCHAR(255) NOT NULL,
    plan         VARCHAR(50)  DEFAULT 'Pro',
    created_at   TIMESTAMPTZ  DEFAULT NOW()
);

-- ─── Vehicles ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vehicles (
    id            SERIAL PRIMARY KEY,
    workshop_id   INT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    customer_name VARCHAR(150) NOT NULL,
    phone         VARCHAR(30),
    email         VARCHAR(150),
    make          VARCHAR(80)  NOT NULL,
    model         VARCHAR(80)  NOT NULL,
    year          SMALLINT,
    plate         VARCHAR(20)  NOT NULL,
    notes         TEXT,
    created_at    TIMESTAMPTZ  DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_workshop ON vehicles(workshop_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_plate    ON vehicles(plate);

-- ─── Reminders ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reminders (
    id          SERIAL PRIMARY KEY,
    vehicle_id  INT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    type        VARCHAR(30) NOT NULL,   -- 'WoF', 'Rego', 'Service', 'Other'
    due_date    DATE NOT NULL,
    status      VARCHAR(20) DEFAULT 'pending',  -- 'pending', 'sent', 'done'
    sent_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reminders_vehicle  ON reminders(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_reminders_due_date ON reminders(due_date);

-- ─── Service History ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS service_history (
    id           SERIAL PRIMARY KEY,
    vehicle_id   INT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    service_date DATE NOT NULL,
    service_type VARCHAR(100),   -- e.g. 'Oil Change', 'WoF Inspection', etc.
    description  TEXT,
    cost         NUMERIC(10,2),
    mileage      INT,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);


