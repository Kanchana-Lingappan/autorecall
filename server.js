'use strict';

require('dotenv').config();
const express        = require('express');
const session        = require('express-session');
const flash          = require('connect-flash');
const methodOverride = require('method-override');
const path           = require('path');

const { startScheduler } = require('./services/schedulerService');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── View Engine ────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// ─── Static Files ───────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─── Body Parsers ───────────────────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ─── Method Override (for PUT/DELETE from HTML forms) ───────
app.use(methodOverride('_method'));

// ─── Session ────────────────────────────────────────────────
app.use(session({
  secret:            process.env.SESSION_SECRET || 'autorecall_secret',
  resave:            false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge:   1000 * 60 * 60 * 8   // 8 hours
  }
}));

// ─── Flash ──────────────────────────────────────────────────
app.use(flash());

// ─── Global template locals ─────────────────────────────────
app.use((req, res, next) => {
  res.locals.shopName = process.env.SHOP_NAME || 'AutoRecall';
  res.locals.year     = new Date().getFullYear();
  next();
});

// ─── Routes ─────────────────────────────────────────────────
app.use('/auth',      require('./routes/auth'));
app.use('/dashboard', require('./routes/dashboard'));
app.use('/customers', require('./routes/customers'));
app.use('/vehicles',  require('./routes/vehicles'));
app.use('/sms',       require('./routes/sms'));
app.use('/settings', require('./routes/settings'));
app.use('/admin',    require('./routes/admin'));

// Root redirect
app.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  return res.redirect('/auth/login');
});

// ─── 404 Handler ────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).render('404', {
    title:    'Page Not Found',
    userName: req.session ? req.session.userName : null
  });
});

// ─── Global Error Handler ───────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).render('error', {
    title:    'Server Error',
    message:  'Something went wrong. Please try again.',
    userName: req.session ? req.session.userName : null
  });
});

// ─── Start Server ───────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚗  AutoRecall running at http://localhost:${PORT}`);
  console.log(`📋  Login: admin@mechshop.com  |  Password: admin123\n`);
  startScheduler();
});

module.exports = app;
