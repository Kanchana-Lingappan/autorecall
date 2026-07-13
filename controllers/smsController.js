'use strict';

const db          = require('../config/db');
const SmsModel    = require('../models/smsModel');
const { sendPromotion: sendBulkSms, TNZ_ENABLED } = require('../services/smsService');

const SmsController = {

  // GET /sms/promotions
  async showPromotions(req, res) {
    try {
      const userId = req.session.userId;

      // Get all customers for this shop (with phone numbers)
      const custResult = await db.query(
        `SELECT c.id, c.first_name, c.last_name, c.phone
         FROM customers c
         WHERE c.user_id = $1
           AND c.phone IS NOT NULL
           AND c.phone != ''
         ORDER BY c.first_name, c.last_name`,
        [userId]
      );

      // Get SMS history + total count via model
      const logResult   = { rows: await SmsModel.findByUser(userId, 50) };
      const totalResult = { rows: [{ count: await SmsModel.countByUser(userId) }] };

      // Shop name for templates
      const shopResult = await db.query(
        `SELECT name FROM users WHERE id = $1`, [userId]
      );

      res.render('sms/promotions', {
        title:      'SMS Centre',
        userName:   req.session.userName,
        customers:  custResult.rows,
        logs:       logResult.rows,
        total:      parseInt(totalResult.rows[0].count) || 0,
        shopName:   shopResult.rows[0]?.name || req.session.shopName || 'Your Shop',
        tnzEnabled: TNZ_ENABLED,
        errors:     [],
        success:    []
      });
    } catch (err) {
      console.error('showPromotions error:', err);
      res.render('sms/promotions', {
        title:    'SMS Centre',
        userName: req.session.userName,
        customers: [], logs: [], total: 0,
        shopName: req.session.shopName || 'Your Shop',
        tnzEnabled: TNZ_ENABLED,
        errors: ['Failed to load page. Please try again.'], success: []
      });
    }
  },

  // POST /sms/promotions
  async sendPromotion(req, res) {
    try {
      const userId     = req.session.userId;
      const { message, customer_ids } = req.body;
      const errors  = [];
      const success = [];

      if (!message || !message.trim()) errors.push('Message is required.');
      if (!customer_ids || customer_ids.length === 0) errors.push('Please select at least one customer.');

      if (errors.length) {
        return res.redirect('/sms/promotions?error=' + encodeURIComponent(errors[0]));
      }

      // Normalise — could be string or array
      const ids = Array.isArray(customer_ids) ? customer_ids : [customer_ids];

      // Fetch phone numbers for selected customers (owned by this shop)
      const custResult = await db.query(
        `SELECT id, phone FROM customers
         WHERE id = ANY($1::int[]) AND user_id = $2 AND phone IS NOT NULL AND phone != ''`,
        [ids, userId]
      );

      if (custResult.rows.length === 0) {
        return res.redirect('/sms/promotions?error=' + encodeURIComponent('No valid customers found.'));
      }

      const phones      = custResult.rows.map(r => r.phone);
      const customerIds = custResult.rows.map(r => r.id);

      await sendBulkSms({ phones, message, customer_ids: customerIds });

      res.redirect('/sms/promotions?success=' + encodeURIComponent(`SMS sent to ${phones.length} customer(s).`));
    } catch (err) {
      console.error('sendPromotion error:', err);
      res.redirect('/sms/promotions?error=' + encodeURIComponent('Failed to send SMS. Please try again.'));
    }
  }
};

module.exports = SmsController;