'use strict';

const db = require('../config/db');

const PLAN_PRICE = { trial: 0, starter: 29, pro: 59, enterprise: 120 };

// Middleware: attaches res.locals.statusBar and adminEmail to every admin request
module.exports = async function adminData(req, res, next) {
  try {
    const r = await db.query(`
      SELECT
        COUNT(*)                                                              AS total_shops,
        COUNT(*) FILTER (WHERE COALESCE(shop_status,'active') = 'active')   AS active_shops,
        COUNT(*) FILTER (WHERE COALESCE(plan,'trial') = 'trial')            AS trials,
        COALESCE(json_agg(COALESCE(plan,'trial')) FILTER (WHERE id IS NOT NULL), '[]'::json) AS plans
      FROM users
      WHERE role = 'owner'
    `);
    const row   = r.rows[0];
    const plans = Array.isArray(row.plans) ? row.plans : [];
    const mrr   = plans.reduce((s, p) => s + (PLAN_PRICE[p] || 0), 0);

    const vr = await db.query(`SELECT COUNT(*) FROM vehicles`);
    const rr = await db.query(
      `SELECT COUNT(*) FROM sms_logs WHERE DATE(sent_at) = CURRENT_DATE`
    );

    res.locals.statusBar = {
      total_shops:     parseInt(row.total_shops)   || 0,
      active_shops:    parseInt(row.active_shops)  || 0,
      trials:          parseInt(row.trials)         || 0,
      mrr,
      total_vehicles:  parseInt(vr.rows[0].count)  || 0,
      reminders_today: parseInt(rr.rows[0].count)  || 0
    };

    res.locals.adminEmail = req.session.userEmail || '';
    res.locals.adminName  = req.session.userName  || 'Admin';
    res.locals.currentPage = '';   // overridden per-view
  } catch (e) {
    console.error('[adminData middleware]', e.message);
    res.locals.statusBar   = { total_shops:0, active_shops:0, trials:0, mrr:0, total_vehicles:0, reminders_today:0 };
    res.locals.adminEmail  = '';
    res.locals.adminName   = 'Admin';
    res.locals.currentPage = '';
  }
  next();
};
