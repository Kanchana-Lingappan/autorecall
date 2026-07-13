-- ============================================================
--  AutoRecall - Mechanic Shop Database Schema
--  Database: autorecall | PostgreSQL
-- ============================================================

DROP TABLE IF EXISTS sms_logs CASCADE;
DROP TABLE IF EXISTS vehicles CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================
--  USERS (Shop owner login)
-- ============================================================
CREATE TABLE users (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100)  NOT NULL,
    email       VARCHAR(150)  UNIQUE NOT NULL,
    password    VARCHAR(255)  NOT NULL,
    created_at  TIMESTAMP     DEFAULT NOW()
);

-- ============================================================
--  CUSTOMERS
-- ============================================================
CREATE TABLE customers (
    id          SERIAL PRIMARY KEY,
    first_name  VARCHAR(100)  NOT NULL,
    last_name   VARCHAR(100)  NOT NULL,
    email       VARCHAR(150),
    phone       VARCHAR(20)   NOT NULL,   -- NZ format e.g. +6421xxxxxxx
    address     TEXT,
    notes       TEXT,
    created_at  TIMESTAMP     DEFAULT NOW(),
    updated_at  TIMESTAMP     DEFAULT NOW()
);

-- ============================================================
--  VEHICLES
-- ============================================================
CREATE TABLE vehicles (
    id             SERIAL PRIMARY KEY,
    customer_id    INTEGER       NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    rego_plate     VARCHAR(20)   NOT NULL UNIQUE,
    make           VARCHAR(100)  NOT NULL,
    model          VARCHAR(100)  NOT NULL,
    year           INTEGER,
    color          VARCHAR(50),
    wof_due_date   DATE,
    rego_due_date  DATE,
    last_service   DATE,
    notes          TEXT,
    created_at     TIMESTAMP     DEFAULT NOW(),
    updated_at     TIMESTAMP     DEFAULT NOW()
);

-- ============================================================
--  SMS LOGS
-- ============================================================
CREATE TABLE sms_logs (
    id           SERIAL PRIMARY KEY,
    customer_id  INTEGER      REFERENCES customers(id) ON DELETE SET NULL,
    vehicle_id   INTEGER      REFERENCES vehicles(id)  ON DELETE SET NULL,
    phone_number VARCHAR(20)  NOT NULL,
    message      TEXT         NOT NULL,
    sms_type     VARCHAR(50)  NOT NULL,  -- 'wof_reminder' | 'rego_reminder' | 'promotion'
    status       VARCHAR(20)  DEFAULT 'sent',
    twilio_sid   VARCHAR(100),
    sent_at      TIMESTAMP    DEFAULT NOW()
);

-- ============================================================
--  INDEXES
-- ============================================================
CREATE INDEX idx_vehicles_customer_id ON vehicles(customer_id);
CREATE INDEX idx_vehicles_wof_due     ON vehicles(wof_due_date);
CREATE INDEX idx_vehicles_rego_due    ON vehicles(rego_due_date);
CREATE INDEX idx_sms_logs_customer_id ON sms_logs(customer_id);
CREATE INDEX idx_sms_logs_sent_at     ON sms_logs(sent_at);

-- ============================================================
--  Auto-update updated_at trigger
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_customers_updated_at
    BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_vehicles_updated_at
    BEFORE UPDATE ON vehicles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
--  DEFAULT ADMIN  (password: admin123)
-- ============================================================
INSERT INTO users (name, email, password)
VALUES (
    'Shop Owner',
    'admin@mechshop.com',
    '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
);
