'use strict';

const bcrypt = require('bcryptjs');
const db     = require('../config/db');

const SettingsController = {

  async show(req, res) {
    try {
      console.log('[Settings] Loading for userId:', req.session.userId);
      const result = await db.query(
        `SELECT * FROM shop_settings WHERE user_id = $1`, [req.session.userId]
      );
      console.log('[Settings] Rows found:', result.rows.length);
      // If no saved settings yet, pre-fill from session/env so fields aren't blank
      const settings = result.rows[0] || {
        shop_name:     req.session.shopName || process.env.SHOP_NAME || '',
        shop_phone:    '',
        shop_address:  '',
        remind_4weeks: true,
        remind_2weeks: true,
        remind_3days:  true
      };
      res.render('settings/index', {
        title:    'Settings',
        userName: req.session.userName,
        shopName: settings.shop_name || process.env.SHOP_NAME || 'AutoRecall',
        settings,
        errors:   req.flash('error'),
        success:  req.flash('success')
      });
    } catch (err) {
      console.error('[Settings] Error:', err.message);
      req.flash('error', 'Failed to load settings. Make sure you have run the settings migration SQL.');
      res.redirect('/dashboard');
    }
  },

  async saveWorkshop(req, res) {
    const { shop_name, shop_phone, shop_address } = req.body;
    try {
      await db.query(
        `INSERT INTO shop_settings (user_id, shop_name, shop_phone, shop_address)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id) DO UPDATE
         SET shop_name=$2, shop_phone=$3, shop_address=$4`,
        [req.session.userId, shop_name, shop_phone, shop_address]
      );
      req.session.shopName = shop_name;
      req.flash('success', 'Workshop details saved.');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to save workshop details.');
    }
    res.redirect('/settings');
  },

  async saveReminders(req, res) {
    const remind_4weeks = req.body.remind_4weeks === '1';
    const remind_2weeks = req.body.remind_2weeks === '1';
    const remind_3days  = req.body.remind_3days  === '1';
    try {
      await db.query(
        `INSERT INTO shop_settings (user_id, remind_4weeks, remind_2weeks, remind_3days)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id) DO UPDATE
         SET remind_4weeks=$2, remind_2weeks=$3, remind_3days=$4`,
        [req.session.userId, remind_4weeks, remind_2weeks, remind_3days]
      );
      req.flash('success', 'Reminder schedule saved.');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to save reminder schedule.');
    }
    res.redirect('/settings');
  },

  async changePassword(req, res) {
    const { current_password, new_password, confirm_password } = req.body;

    if (new_password !== confirm_password) {
      req.flash('error', 'New passwords do not match.');
      return res.redirect('/settings');
    }
    if (new_password.length < 6) {
      req.flash('error', 'Password must be at least 6 characters.');
      return res.redirect('/settings');
    }

    try {
      const result = await db.query(`SELECT password FROM users WHERE id=$1`, [req.session.userId]);
      const user   = result.rows[0];
      const match  = await bcrypt.compare(current_password, user.password);

      if (!match) {
        req.flash('error', 'Current password is incorrect.');
        return res.redirect('/settings');
      }

      const hash = await bcrypt.hash(new_password, 10);
      await db.query(`UPDATE users SET password=$1 WHERE id=$2`, [hash, req.session.userId]);
      req.flash('success', 'Password updated successfully.');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to update password.');
    }
    res.redirect('/settings');
  }
};

module.exports = SettingsController;