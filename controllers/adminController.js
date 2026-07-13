'use strict';

const bcrypt = require('bcryptjs');
const db     = require('../config/db');

const PLAN_PRICE = { trial: 0, starter: 29, pro: 59, enterprise: 120 };

async function logActivity(action, color = 'green') {
  try { await db.query(`INSERT INTO activity_log (action, color) VALUES ($1,$2)`, [action, color]); }
  catch(e) { /* non-fatal */ }
}

const AdminController = {

  // ── Admin Login ────────────────────────────────────────────────────────────
  showLogin(req, res) {
    if (req.session && req.session.userRole === 'admin') return res.redirect('/admin');
    res.render('admin/login', { errors: req.flash('error') });
  },

  async handleLogin(req, res) {
    const { email, password } = req.body;
    try {
      const result = await db.query(
        `SELECT * FROM users WHERE email=$1 AND role='admin'`, [email.toLowerCase().trim()]
      );
      const user = result.rows[0];
      if (!user || !(await bcrypt.compare(password, user.password))) {
        req.flash('error', 'Invalid credentials.');
        return res.redirect('/admin/login');
      }
      req.session.userId    = user.id;
      req.session.userName  = user.name;
      req.session.userEmail = user.email;
      req.session.userRole  = user.role;
      return res.redirect('/admin');
    } catch (err) {
      console.error('[Admin Login]', err.message);
      req.flash('error', 'Something went wrong.');
      return res.redirect('/admin/login');
    }
  },

  logout(req, res) {
    req.session.destroy(() => res.redirect('/admin/login'));
  },

  // ── Dashboard ──────────────────────────────────────────────────────────────
  async dashboard(req, res) {
    try {
      const planRows = await db.query(`SELECT COALESCE(plan,'trial') AS plan FROM users WHERE role='owner'`);
      const mrr = planRows.rows.reduce((s, r) => s + (PLAN_PRICE[r.plan] || 0), 0);

      const s = (await db.query(`
        SELECT
          (SELECT COUNT(*) FROM users WHERE role='owner') AS total_shops,
          (SELECT COUNT(*) FROM users WHERE role='owner' AND COALESCE(shop_status,'active')='active') AS active_shops,
          (SELECT COUNT(*) FROM customers)  AS total_customers,
          (SELECT COUNT(*) FROM vehicles)   AS total_vehicles,
          (SELECT COUNT(*) FROM users WHERE role IN ('owner','staff')) AS total_users,
          (SELECT COUNT(*) FROM sms_logs WHERE sent_at >= date_trunc('month', NOW())) AS reminders_this_month,
          (SELECT COUNT(*) FROM sms_logs WHERE COALESCE(sms_status,'sent')='failed') AS failed_sms
      `)).rows[0];

      const shops = (await db.query(`
        SELECT u.id, u.email, u.created_at,
          COALESCE(u.plan,'trial')             AS plan,
          COALESCE(u.shop_status,'active')     AS shop_status,
          COALESCE(ss.shop_name,'Unnamed Shop') AS shop_name,
          COUNT(DISTINCT v.id)                 AS vehicle_count
        FROM users u
        LEFT JOIN shop_settings ss ON ss.user_id   = u.id
        LEFT JOIN customers c      ON c.user_id    = u.id
        LEFT JOIN vehicles v       ON v.customer_id = c.id
        WHERE u.role='owner'
        GROUP BY u.id, u.email, u.created_at, u.plan, u.shop_status, ss.shop_name
        ORDER BY u.created_at DESC LIMIT 5
      `)).rows;

      const reminders = (await db.query(`
        SELECT sl.sent_at, COALESCE(sl.sms_status,'sent') AS status,
          COALESCE(sl.channel,'sms') AS channel,
          COALESCE(sl.reminder_type,'wof') AS reminder_type,
          c.first_name || ' ' || c.last_name AS customer_name,
          COALESCE(ss.shop_name,'Unknown') AS shop_name
        FROM sms_logs sl
        JOIN customers c ON c.id=sl.customer_id
        JOIN users u ON u.id=c.user_id
        LEFT JOIN shop_settings ss ON ss.user_id=u.id
        ORDER BY sl.sent_at DESC LIMIT 8
      `).catch(() => ({ rows: [] }))).rows;

      res.render('admin/dashboard', {
        title: 'Admin Dashboard', currentPage: 'dashboard',
        stats: { ...s, mrr }, shops, reminders,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[Admin Dashboard]', err.message);
      req.flash('error', 'Failed to load dashboard: ' + err.message);
      res.redirect('/admin/login');
    }
  },

  // ── Shops ──────────────────────────────────────────────────────────────────
  async shops(req, res) {
    try {
      const shops = (await db.query(`
        SELECT u.id, u.email, u.created_at,
          COALESCE(u.plan,'trial')              AS plan,
          COALESCE(u.shop_status,'active')      AS shop_status,
          COALESCE(u.city,'')                   AS city,
          u.billing_date,
          COALESCE(ss.shop_name,'Unnamed Shop') AS shop_name,
          COALESCE(u.name, u.email)             AS owner_name,
          COUNT(DISTINCT v.id)                  AS vehicle_count
        FROM users u
        LEFT JOIN shop_settings ss ON ss.user_id   = u.id
        LEFT JOIN customers c      ON c.user_id    = u.id
        LEFT JOIN vehicles v       ON v.customer_id = c.id
        WHERE u.role='owner'
        GROUP BY u.id, u.email, u.created_at, u.plan, u.shop_status, u.city, u.billing_date, ss.shop_name, u.name
        ORDER BY u.created_at DESC
      `)).rows;

      const counts = {
        total:    shops.length,
        active:   shops.filter(s => s.shop_status === 'active').length,
        inactive: shops.filter(s => s.shop_status === 'inactive').length,
        trial:    shops.filter(s => s.plan === 'trial').length
      };
      res.render('admin/shops', {
        title: 'Shops', currentPage: 'shops',
        shops, counts,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[Admin Shops]', err.message);
      req.flash('error', 'Failed to load shops.');
      res.redirect('/admin');
    }
  },

  async toggleShopStatus(req, res) {
    const { id } = req.params;
    try {
      const r = await db.query(`SELECT shop_status FROM users WHERE id=$1`, [id]);
      const next = (r.rows[0]?.shop_status || 'active') === 'active' ? 'inactive' : 'active';
      await db.query(`UPDATE users SET shop_status=$1 WHERE id=$2`, [next, id]);
      const sr = await db.query(`SELECT shop_name FROM shop_settings WHERE user_id=$1`, [id]);
      await logActivity(`Shop ${sr.rows[0]?.shop_name || 'Unknown'} ${next}`, next === 'active' ? 'green' : 'red');
      req.flash('success', `Shop ${next}.`);
    } catch(e) { req.flash('error', 'Failed.'); }
    res.redirect('/admin/shops');
  },

  // ── Users ──────────────────────────────────────────────────────────────────
  async users(req, res) {
    try {
      const users = (await db.query(`
        SELECT u.id, COALESCE(u.name, u.email) AS name, u.email,
          u.role, u.created_at,
          COALESCE(ss.shop_name,'—') AS shop_name
        FROM users u
        LEFT JOIN shop_settings ss ON ss.user_id=u.id
        WHERE u.role IN ('owner','staff')
        ORDER BY u.created_at DESC
      `)).rows;
      res.render('admin/users', {
        title: 'Users', currentPage: 'users',
        users,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[Admin Users]', err.message);
      req.flash('error', 'Failed to load users.');
      res.redirect('/admin');
    }
  },

  async removeUser(req, res) {
    try {
      await db.query(`DELETE FROM users WHERE id=$1 AND role='owner'`, [req.params.id]);
      req.flash('success', 'User removed.');
    } catch(e) { req.flash('error', 'Failed to remove user.'); }
    res.redirect('/admin/users');
  },

  // ── Billing ────────────────────────────────────────────────────────────────
  async billing(req, res) {
    try {
      const shops = (await db.query(`
        SELECT u.id, u.email,
          COALESCE(u.plan,'trial')              AS plan,
          COALESCE(u.shop_status,'active')      AS shop_status,
          COALESCE(u.city,'')                   AS city,
          u.billing_date,
          COALESCE(ss.shop_name,'Unnamed Shop') AS shop_name
        FROM users u
        LEFT JOIN shop_settings ss ON ss.user_id=u.id
        WHERE u.role='owner'
        ORDER BY u.created_at DESC
      `)).rows;

      const mrr = shops.reduce((s, r) => s + (PLAN_PRICE[r.plan] || 0), 0);
      res.render('admin/billing', {
        title: 'Billing & Plans', currentPage: 'billing',
        shops, mrr,
        arr:          mrr * 12,
        avg_per_shop: shops.length ? Math.round(mrr / shops.length) : 0,
        trials:       shops.filter(s => s.plan === 'trial').length,
        plan_prices:  PLAN_PRICE,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[Admin Billing]', err.message);
      req.flash('error', 'Failed to load billing.');
      res.redirect('/admin');
    }
  },

  async changePlan(req, res) {
    const { id } = req.params;
    const { plan } = req.body;
    if (!PLAN_PRICE.hasOwnProperty(plan)) { req.flash('error', 'Invalid plan.'); return res.redirect('/admin/billing'); }
    try {
      const bd = new Date(); bd.setDate(bd.getDate() + 30);
      await db.query(`UPDATE users SET plan=$1, billing_date=$2 WHERE id=$3`, [plan, bd, id]);
      const sr = await db.query(`SELECT shop_name FROM shop_settings WHERE user_id=$1`, [id]);
      await logActivity(`Plan for ${sr.rows[0]?.shop_name || 'Shop'} changed to ${plan}`, 'blue');
      req.flash('success', `Plan updated to ${plan}.`);
    } catch(e) { req.flash('error', 'Failed to change plan.'); }
    res.redirect('/admin/billing');
  },

  // ── Activity Log ───────────────────────────────────────────────────────────
  async activity(req, res) {
    try {
      const logs = (await db.query(
        `SELECT id, action, color, created_at FROM activity_log ORDER BY created_at DESC LIMIT 50`
      )).rows;
      res.render('admin/activity', {
        title: 'Activity Log', currentPage: 'activity',
        logs,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[Activity]', err.message);
      req.flash('error', 'Failed to load activity log.');
      res.redirect('/admin');
    }
  },

  async clearActivity(req, res) {
    try {
      await db.query(`DELETE FROM activity_log`);
      await logActivity('Activity log cleared', 'yellow');
      req.flash('success', 'Activity log cleared.');
    } catch(e) { req.flash('error', 'Failed.'); }
    res.redirect('/admin/activity');
  },

  // ── Announcements ──────────────────────────────────────────────────────────
  async announcements(req, res) {
    try {
      const announcements = (await db.query(`SELECT * FROM announcements ORDER BY created_at DESC`)).rows;
      res.render('admin/announcements', {
        title: 'Announcements', currentPage: 'announcements',
        announcements,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[Announcements]', err.message);
      req.flash('error', 'Failed to load announcements.');
      res.redirect('/admin');
    }
  },

  async createAnnouncement(req, res) {
    const { title, message } = req.body;
    if (!title || !message) { req.flash('error', 'Title and message required.'); return res.redirect('/admin/announcements'); }
    try {
      await db.query(`INSERT INTO announcements (title, message) VALUES ($1,$2)`, [title, message]);
      await logActivity(`Announcement "${title}" published`, 'yellow');
      req.flash('success', 'Announcement published.');
    } catch(e) { req.flash('error', 'Failed.'); }
    res.redirect('/admin/announcements');
  },

  async deleteAnnouncement(req, res) {
    try {
      await db.query(`DELETE FROM announcements WHERE id=$1`, [req.params.id]);
      req.flash('success', 'Announcement removed.');
    } catch(e) { req.flash('error', 'Failed.'); }
    res.redirect('/admin/announcements');
  },

  // ── System Settings ────────────────────────────────────────────────────────
  async settings(req, res) {
    try {
      const rows = (await db.query(`SELECT key, value FROM system_settings`)).rows;
      const settings = {};
      rows.forEach(r => { settings[r.key] = r.value; });
      res.render('admin/settings', {
        title: 'System Settings', currentPage: 'settings',
        settings,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[Settings]', err.message);
      req.flash('error', 'Failed to load settings.');
      res.redirect('/admin');
    }
  },

  async saveSettings(req, res) {
    const { platform_name, support_email, new_password,
            self_registration, email_reminders, trial_plan, maintenance_mode } = req.body;
    const upsert = (k, v) => db.query(
      `INSERT INTO system_settings (key,value) VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=$2`, [k, v]
    );
    try {
      await upsert('platform_name',    platform_name   || 'AutoRecall');
      await upsert('support_email',    support_email   || '');
      await upsert('self_registration', self_registration === 'on' ? 'true' : 'false');
      await upsert('email_reminders',  email_reminders  === 'on' ? 'true' : 'false');
      await upsert('trial_plan',       trial_plan       === 'on' ? 'true' : 'false');
      await upsert('maintenance_mode', maintenance_mode === 'on' ? 'true' : 'false');
      if (new_password && new_password.trim().length >= 6) {
        const hash = await bcrypt.hash(new_password, 10);
        await db.query(`UPDATE users SET password=$1 WHERE role='admin'`, [hash]);
      }
      await logActivity('System settings updated', 'blue');
      req.flash('success', 'Settings saved.');
    } catch(e) {
      console.error('[Save Settings]', e.message);
      req.flash('error', 'Failed to save settings.');
    }
    res.redirect('/admin/settings');
  },

  // ── Create Shop ────────────────────────────────────────────────────────────
  showCreateShop(req, res) {
    res.render('admin/create-shop', {
      title: 'Create Shop', currentPage: 'shops',
      errors: req.flash('error'), success: req.flash('success')
    });
  },

  async createShop(req, res) {
    const { shop_name, email, password, shop_phone, shop_address, city, plan } = req.body;
    if (!shop_name || !email || !password) {
      req.flash('error', 'Shop name, email and password are required.');
      return res.redirect('/admin/create-shop');
    }
    try {
      const exists = await db.query(`SELECT id FROM users WHERE email=$1`, [email]);
      if (exists.rows.length > 0) {
        req.flash('error', 'That email is already registered.');
        return res.redirect('/admin/create-shop');
      }
      const hash = await bcrypt.hash(password, 10);
      const bd = new Date(); bd.setDate(bd.getDate() + 30);
      const userId = (await db.query(
        `INSERT INTO users (name, email, password, role, plan, shop_status, city, billing_date)
         VALUES ($1,$2,$3,'owner',$4,'active',$5,$6) RETURNING id`,
        [shop_name, email, hash, plan || 'trial', city || null, bd]
      )).rows[0].id;
      await db.query(
        `INSERT INTO shop_settings (user_id, shop_name, shop_phone, shop_address) VALUES ($1,$2,$3,$4)`,
        [userId, shop_name, shop_phone || null, shop_address || null]
      );
      await logActivity(`Shop ${shop_name} created`, 'green');
      req.flash('success', `Shop "${shop_name}" created. Login: ${email}`);
      res.redirect('/admin');
    } catch (err) {
      console.error('[CreateShop]', err.message);
      req.flash('error', 'Failed to create shop: ' + err.message);
      res.redirect('/admin/create-shop');
    }
  },

  // ── Edit Shop ──────────────────────────────────────────────────────────────
  async showEditShop(req, res) {
    try {
      const { id } = req.params;
      const shop = (await db.query(`
        SELECT u.id, u.email, COALESCE(u.plan,'trial') AS plan, u.city,
          COALESCE(u.shop_status,'active') AS shop_status,
          s.shop_name, s.shop_phone, s.shop_address
        FROM users u LEFT JOIN shop_settings s ON s.user_id=u.id
        WHERE u.id=$1 AND u.role='owner'`, [id]
      )).rows[0];
      if (!shop) { req.flash('error', 'Shop not found.'); return res.redirect('/admin'); }
      res.render('admin/edit-shop', {
        title: 'Edit Shop', currentPage: 'shops',
        shop,
        errors: req.flash('error'), success: req.flash('success')
      });
    } catch (err) {
      console.error('[EditShop]', err.message);
      req.flash('error', 'Failed to load shop.');
      res.redirect('/admin');
    }
  },

  async editShop(req, res) {
    const { id } = req.params;
    const { shop_name, shop_phone, shop_address, email, password, city, plan } = req.body;
    try {
      await db.query(`UPDATE users SET email=$1, name=$2, city=$3, plan=$4 WHERE id=$5`,
        [email, shop_name, city || null, plan || 'trial', id]);
      await db.query(`
        INSERT INTO shop_settings (user_id, shop_name, shop_phone, shop_address)
        VALUES ($1,$2,$3,$4)
        ON CONFLICT (user_id) DO UPDATE SET shop_name=$2, shop_phone=$3, shop_address=$4`,
        [id, shop_name, shop_phone || null, shop_address || null]);
      if (password && password.trim().length >= 6) {
        const hash = await bcrypt.hash(password, 10);
        await db.query(`UPDATE users SET password=$1 WHERE id=$2`, [hash, id]);
      }
      await logActivity(`Shop ${shop_name} updated`, 'blue');
      req.flash('success', `${shop_name} updated.`);
      res.redirect('/admin');
    } catch (err) {
      console.error('[EditShop Save]', err.message);
      req.flash('error', 'Failed to update shop.');
      res.redirect(`/admin/shops/${id}/edit`);
    }
  },

  // ── Delete Shop ────────────────────────────────────────────────────────────
  async deleteShop(req, res) {
    try {
      const { id } = req.params;
      const sr = await db.query(`SELECT shop_name FROM shop_settings WHERE user_id=$1`, [id]);
      const shopName = sr.rows[0]?.shop_name || 'Shop';
      await db.query(`DELETE FROM users WHERE id=$1 AND role='owner'`, [id]);
      await logActivity(`Shop ${shopName} deleted`, 'red');
      req.flash('success', `${shopName} removed.`);
    } catch (err) {
      console.error('[DeleteShop]', err.message);
      req.flash('error', 'Failed to delete shop.');
    }
    res.redirect('/admin');
  }
};

module.exports = AdminController;