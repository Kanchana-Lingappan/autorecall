'use strict';

/**
 * AutoRecall — Database Initializer
 * Run this once to create all tables, indexes, triggers, and the default admin.
 *
 * Usage:
 *   node db-init.js
 *
 * Default Admin Login (change after first use!):
 *   Email:    admin@mechshop.com
 *   Password: admin123
 */

const fs   = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     parseInt(process.env.DB_PORT, 10),
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function run() {
  console.log('\n🔧  AutoRecall — Database Initializer');
  console.log('━'.repeat(45));
  console.log(`📡  Connecting to PostgreSQL...`);
  console.log(`    Host:     ${process.env.DB_HOST}:${process.env.DB_PORT}`);
  console.log(`    Database: ${process.env.DB_NAME}`);
  console.log(`    User:     ${process.env.DB_USER}\n`);

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(schemaSql);

    console.log('✅  Tables created:');
    console.log('    • users');
    console.log('    • customers');
    console.log('    • vehicles');
    console.log('    • sms_logs');
    console.log('\n✅  Indexes created (wof_due, rego_due, customer_id, sent_at)');
    console.log('✅  Triggers created (auto-update updated_at)');
    console.log('✅  Default admin inserted\n');
    console.log('━'.repeat(45));
    console.log('🎉  Database ready! Start the app with: npm start');
    console.log('🔑  Login: admin@mechshop.com  |  Password: admin123');
    console.log('━'.repeat(45) + '\n');
  } catch (err) {
    console.error('❌  Error initializing database:', err.message);
    console.error('    Check your .env DB credentials and make sure the database exists.\n');
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
