'use strict';

const db = require('../config/db');

const SmsModel = {

  // Get all SMS logs (used by dashboard)
  async getAll(limit = 100) {
    const result = await db.query(
      `SELECT * FROM sms_logs ORDER BY id DESC LIMIT $1`, [limit]
    );
    return result.rows;
  },

  async create({ customer_id = null, vehicle_id = null, phone_number, message, sms_type = 'promotion', status = 'sent', twilio_sid = null }) {
    try {
      await db.query(
        `INSERT INTO sms_logs (customer_id, vehicle_id, phone_number, message, sms_type, sms_status, twilio_sid, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [customer_id, vehicle_id, phone_number, message, sms_type, status, twilio_sid]
      );
    } catch (err) {
      // Log but don't crash — SMS was already sent
      console.error('SmsModel.create error:', err.message);
    }
  },

  async findByUser(userId, limit = 50) {
    const result = await db.query(
      `SELECT sl.id, sl.phone_number, sl.message, sl.sms_status AS status, sl.sms_type
       FROM sms_logs sl
       LEFT JOIN customers c ON c.id = sl.customer_id
       WHERE c.user_id = $1
       ORDER BY sl.id DESC
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  },

  async countByUser(userId) {
    const result = await db.query(
      `SELECT COUNT(*) AS count FROM sms_logs sl
       LEFT JOIN customers c ON c.id = sl.customer_id
       WHERE c.user_id = $1`,
      [userId]
    );
    return parseInt(result.rows[0].count) || 0;
  }
};

module.exports = SmsModel;