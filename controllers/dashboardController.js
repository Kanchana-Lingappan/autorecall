'use strict';

const db            = require('../config/db');
const VehicleModel  = require('../models/vehicleModel');
const CustomerModel = require('../models/customerModel');
const SmsModel      = require('../models/smsModel');

const DashboardController = {

  async index(req, res) {
    try {
      const userId = req.session.userId;

      const [vehicleStats, customerCount, recentSms, upcomingVehicles] = await Promise.all([
        VehicleModel.getStats(userId),
        db.query('SELECT COUNT(*) FROM customers WHERE user_id = $1', [userId]),
        SmsModel.getAll(5),
        db.query(`
          SELECT v.*, c.first_name, c.last_name, c.phone
          FROM vehicles v
          JOIN customers c ON c.id = v.customer_id
          WHERE c.user_id = $1
            AND (
              v.wof_due_date     BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
           OR v.oil_change_date  BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
            )
          ORDER BY LEAST(
            COALESCE(v.wof_due_date,    '9999-12-31'::date),
            COALESCE(v.oil_change_date, '9999-12-31'::date)
          )
          LIMIT 10
        `, [userId])
      ]);

      res.render('dashboard', {
        title:            'Dashboard',
        userName:         req.session.userName,
        stats:            vehicleStats,
        totalCustomers:   parseInt(customerCount.rows[0].count, 10),
        recentSms,
        upcomingVehicles: upcomingVehicles.rows,
        errors:           req.flash('error'),
        success:          req.flash('success')
      });

    } catch (err) {
      console.error('Dashboard error:', err);
      req.flash('error', 'Failed to load dashboard.');
      res.render('dashboard', {
        title: 'Dashboard', userName: req.session.userName,
        stats: {}, totalCustomers: 0, recentSms: [], upcomingVehicles: [],
        errors: req.flash('error'), success: []
      });
    }
  }
};

module.exports = DashboardController;